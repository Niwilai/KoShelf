//! Statistics loading: parse, filter, tag, and package reading data.
//!
//! Uses DB queries instead of in-memory item collections for content-type
//! tagging and library-item filtering.

use crate::app::config::SiteConfig;
use crate::shelf::statistics::compute::sessions;
use crate::shelf::statistics::{PageScaling, StatisticsCalculator};
use crate::shelf::time_config::TimeConfig;
use crate::source::koreader::StatisticsParser;
use crate::source::koreader::types::{PageStat, StatBook, StatisticsData};
use crate::store::memory::ReadingData;
use crate::store::sqlite::repo::LibraryRepository;
use anyhow::Result;
use log::{info, warn};
use std::collections::{HashMap, HashSet};
use std::path::PathBuf;

/// Load and process reading statistics using DB queries for filtering and tagging.
///
/// Called after library ingest at startup, and during rebuild when stats DB changes.
pub async fn load_reading_data(
    config: &SiteConfig,
    repo: &LibraryRepository,
) -> Result<Option<ReadingData>> {
    let existing_dbs: Vec<PathBuf> = config
        .statistics_db_paths
        .iter()
        .filter(|p| {
            let exists = p.exists();
            if !exists {
                warn!(
                    "Statistics database not found, its history is missing from this build: {:?}",
                    p
                );
            }
            exists
        })
        .cloned()
        .collect();
    if existing_dbs.is_empty() {
        return Ok(None);
    }

    let mut data = StatisticsParser::parse_merged(&existing_dbs).await?;
    let total_books = data.books.len();

    if config.min_pages_per_day.is_some() || config.min_time_per_day.is_some() {
        StatisticsCalculator::filter_stats(
            &mut data,
            &config.time_config,
            config.min_pages_per_day,
            config.min_time_per_day,
        );
    }

    if !config.include_all_stats {
        let item_ids = repo.load_all_item_ids().await?;
        if !item_ids.is_empty() {
            let md5s: HashSet<String> = item_ids.into_iter().collect();
            StatisticsCalculator::filter_to_library(&mut data, &md5s);
        }
    }

    let hidden_flow_pages = repo.load_hidden_flow_pages().await?;
    data.apply_hidden_flow_adjustments(&hidden_flow_pages);

    let completed_md5s: HashSet<String> = repo
        .load_completed_item_ids()
        .await?
        .into_iter()
        .map(|id| id.to_lowercase())
        .collect();
    StatisticsCalculator::populate_completions(&mut data, &config.time_config, &completed_md5s);
    apply_display_sitting_filter(&mut data, &config.time_config);

    let content_type_map = repo.load_content_types_by_id().await?;
    data.tag_content_types(&content_type_map);

    let page_scaling = if config.use_stable_page_metadata {
        let scaling_inputs = repo.load_scaling_inputs().await?;
        PageScaling::from_db_inputs(&scaling_inputs, &data)
    } else {
        PageScaling::disabled()
    };

    let ignored = total_books - data.books.len();
    info!(
        "Statistics: {} books ({} ignored), {} with completions",
        data.books.len(),
        ignored,
        data.books
            .iter()
            .filter(|b| b.completions.is_some())
            .count()
    );

    let reading_data = ReadingData {
        stats_data: data,
        time_config: config.time_config.clone(),
        heatmap_scale_max: config.heatmap_scale_max,
        page_scaling,
    };

    sync_reading_stats_to_db(repo, &reading_data).await?;

    Ok(Some(reading_data))
}

/// Keep completions, then drop sittings of three minutes or less from every
/// reading display. Book totals and completion times follow the sittings that remain.
fn apply_display_sitting_filter(data: &mut StatisticsData, time_config: &TimeConfig) {
    let books_with_stats: HashSet<i64> = data
        .page_stats
        .iter()
        .filter(|stat| stat.duration > 0)
        .map(|stat| stat.id_book)
        .collect();
    sessions::retain_display_sittings(&mut data.page_stats);

    let mut time_by_book = HashMap::<i64, i64>::new();
    let mut pages_by_book = HashMap::<i64, HashSet<i64>>::new();
    for stat in &data.page_stats {
        *time_by_book.entry(stat.id_book).or_default() += stat.duration;
        pages_by_book
            .entry(stat.id_book)
            .or_default()
            .insert(stat.page);
    }

    let page_stats = data.page_stats.clone();
    for book in data.books.iter_mut().chain(data.stats_by_md5.values_mut()) {
        if books_with_stats.contains(&book.id) {
            book.total_read_time = Some(time_by_book.get(&book.id).copied().unwrap_or(0));
            book.total_read_pages = Some(
                pages_by_book
                    .get(&book.id)
                    .map(|pages| pages.len() as i64)
                    .unwrap_or(0),
            );
        }
        refresh_completion_stats(book, &page_stats, time_config);
    }
}

fn refresh_completion_stats(
    book: &mut StatBook,
    page_stats: &[PageStat],
    time_config: &TimeConfig,
) {
    let Some(completions) = book.completions.as_mut() else {
        return;
    };
    for completion in &mut completions.entries {
        let stats: Vec<&PageStat> = page_stats
            .iter()
            .filter(|stat| {
                if stat.id_book != book.id || stat.duration <= 0 {
                    return false;
                }
                let day = time_config.format_date(stat.start_time);
                day >= completion.start_date && day <= completion.end_date
            })
            .collect();
        completion.reading_time = stats.iter().map(|stat| stat.duration).sum();
        completion.pages_read = stats
            .iter()
            .map(|stat| stat.page)
            .collect::<HashSet<_>>()
            .len() as i64;
        let owned: Vec<PageStat> = stats.into_iter().cloned().collect();
        completion.session_count = sessions::session_count(&owned);
    }
}

/// Write `last_open_at` and `total_reading_time_sec` from in-memory
/// statistics back into `library_items` so list queries can sort by them.
pub async fn sync_reading_stats_to_db(
    repo: &LibraryRepository,
    reading_data: &ReadingData,
) -> Result<()> {
    let updates: Vec<(String, Option<String>, Option<i64>)> = reading_data
        .stats_data
        .stats_by_md5
        .iter()
        .map(|(md5, stat_book)| {
            let last_open_at = stat_book
                .last_open
                .map(|ts| reading_data.time_config.format_timestamp_rfc3339(ts));
            (md5.to_lowercase(), last_open_at, stat_book.total_read_time)
        })
        .collect();

    let total = updates.len();
    let with_last_open = updates.iter().filter(|(_, lo, _)| lo.is_some()).count();
    let changed = repo.sync_reading_stats(&updates).await?;
    info!(
        "Reading stats sync: {} candidates ({} with last_open_at), {} DB rows updated",
        total, with_last_open, changed
    );
    Ok(())
}
