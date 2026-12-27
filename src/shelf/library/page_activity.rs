//! Page-activity domain logic — page-level reading heatmap data for a single item.

use std::collections::HashMap;

use anyhow::Result;
use chrono::NaiveDate;

use crate::server::api::responses::library::{
    PageActivityAnnotation, PageActivityAnnotationKind, PageActivityCompletion, PageActivityDay,
    PageActivityEvent, PageActivityPage, PageActivityResponse, PageActivitySitting,
};
use crate::shelf::library::lookup_stat_book;
use crate::shelf::time_config::TimeConfig;
use crate::store::memory::ReadingData;
use crate::store::sqlite::repo::LibraryRepository;

/// Same gap KOReader statistics use to split one sitting from the next.
const SESSION_GAP_SECONDS: i64 = 300;

/// The full result of building page-activity data.
///
/// `response` is the API payload.  `completions` is an internal field used
/// only by the static export pipeline.
pub struct PageActivityData {
    pub response: PageActivityResponse,
    pub completions: Vec<PageActivityCompletion>,
}

/// Daily minutes, a furthest-page line, and the page range of each sitting.
pub fn reading_curve(
    events: &[PageActivityEvent],
    time_config: &TimeConfig,
) -> (Vec<PageActivityDay>, Vec<PageActivitySitting>) {
    let mut ordered = events.to_vec();
    ordered.sort_by_key(|event| event.start_time);

    let mut days: Vec<PageActivityDay> = Vec::new();
    let mut furthest = 0;
    for event in &ordered {
        furthest = furthest.max(event.page);
        let day = time_config.format_date(event.start_time);
        if let Some(last) = days.last_mut()
            && last.day == day
        {
            last.reading_time_sec += event.duration;
            last.page = furthest;
            continue;
        }
        days.push(PageActivityDay {
            day,
            reading_time_sec: event.duration,
            page: furthest,
        });
    }

    let mut sittings = Vec::new();
    let mut current: Option<PageActivitySitting> = None;
    let mut last_end = 0;
    for event in &ordered {
        let end = event.start_time + event.duration;
        match current.as_mut() {
            Some(sitting) if event.start_time - last_end <= SESSION_GAP_SECONDS => {
                sitting.duration_sec += event.duration;
                sitting.start_page = sitting.start_page.min(event.page);
                sitting.end_page = sitting.end_page.max(event.page);
            }
            _ => {
                if let Some(sitting) = current.take() {
                    sittings.push(sitting);
                }
                current = Some(PageActivitySitting {
                    day: time_config.format_date(event.start_time),
                    start_time: event.start_time,
                    duration_sec: event.duration,
                    start_page: event.page,
                    end_page: event.page,
                });
            }
        }
        last_end = end;
    }
    if let Some(sitting) = current {
        sittings.push(sitting);
    }

    (days, sittings)
}

/// Build the page-activity payload for a single library item.
///
/// When `completion_filter` is `None`, all events are aggregated.  When
/// `Some(index)`, only events within that completion's date range are included.
///
/// Returns `None` when the item does not exist or has no linked reading data.
pub async fn page_activity(
    repo: &LibraryRepository,
    item_id: &str,
    reading_data: Option<&ReadingData>,
    completion_filter: Option<usize>,
) -> Result<Option<PageActivityData>> {
    let Some(item) = repo.get_item(item_id).await? else {
        return Ok(None);
    };

    let Some(md5) = item.partial_md5_checksum.as_deref() else {
        return Ok(None);
    };

    let Some(rd) = reading_data else {
        return Ok(None);
    };

    let Some(stat_book) = lookup_stat_book(&rd.stats_data, md5) else {
        return Ok(None);
    };

    let total_pages = stat_book.pages.unwrap_or(0);
    let book_id = stat_book.id;

    // Collect raw page events for this book.
    let events: Vec<PageActivityEvent> = rd
        .stats_data
        .page_stats
        .iter()
        .filter(|ps| ps.id_book == book_id && ps.duration > 0)
        .map(|ps| PageActivityEvent {
            page: ps.page,
            start_time: ps.start_time,
            duration: ps.duration,
        })
        .collect();

    // Map completions (needed before aggregation so we can filter by date range).
    let completions: Vec<PageActivityCompletion> = stat_book
        .completions
        .as_ref()
        .map(|bc| {
            bc.entries
                .iter()
                .enumerate()
                .map(|(i, c)| PageActivityCompletion {
                    index: i,
                    start_date: c.start_date.clone(),
                    end_date: c.end_date.clone(),
                })
                .collect()
        })
        .unwrap_or_default();

    // Determine the time range to aggregate.
    let time_range = completion_filter.and_then(|idx| {
        let c = completions.get(idx)?;
        let start = NaiveDate::parse_from_str(&c.start_date, "%Y-%m-%d")
            .ok()?
            .and_hms_opt(0, 0, 0)?
            .and_utc()
            .timestamp();
        let end = NaiveDate::parse_from_str(&c.end_date, "%Y-%m-%d")
            .ok()?
            .and_hms_opt(23, 59, 59)?
            .and_utc()
            .timestamp();
        Some((start, end))
    });

    let filtered: Vec<PageActivityEvent> = events
        .into_iter()
        .filter(|ev| {
            time_range.is_none_or(|(start, end)| ev.start_time >= start && ev.start_time <= end)
        })
        .collect();

    // Aggregate per-page totals, optionally filtered by completion date range.
    let mut page_map: HashMap<i64, (i64, i64)> = HashMap::new();
    for ev in &filtered {
        let entry = page_map.entry(ev.page).or_insert((0, 0));
        entry.0 += ev.duration;
        entry.1 += 1;
    }

    let mut pages: Vec<PageActivityPage> = page_map
        .into_iter()
        .map(|(page, (total_duration, read_count))| PageActivityPage {
            page,
            total_duration,
            read_count,
        })
        .collect();
    pages.sort_by_key(|p| p.page);

    let (days, sittings) = reading_curve(&filtered, &rd.time_config);

    // Collect annotations that have a page number.
    let all_annotations = repo.get_annotations(item_id, None).await?;
    let annotations: Vec<PageActivityAnnotation> = all_annotations
        .into_iter()
        .filter_map(|a| {
            let page = i64::from(a.pageno?);
            let kind = if a.note.is_some() {
                PageActivityAnnotationKind::Note
            } else if a.text.is_some() {
                PageActivityAnnotationKind::Highlight
            } else {
                PageActivityAnnotationKind::Bookmark
            };
            Some(PageActivityAnnotation { page, kind })
        })
        .collect();

    Ok(Some(PageActivityData {
        response: PageActivityResponse {
            total_pages,
            pages,
            annotations,
            days,
            sittings,
        },
        completions,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::shelf::time_config::TimeConfig;

    fn event(page: i64, start_time: i64, duration: i64) -> PageActivityEvent {
        PageActivityEvent {
            page,
            start_time,
            duration,
        }
    }

    #[test]
    fn curve_keeps_the_furthest_page_and_splits_sittings_on_the_gap() {
        let time = TimeConfig::new(None, 0);
        // 2026-12-21 12:00:00 UTC-ish; exact local day is not asserted.
        let start = 1_766_318_400;
        let events = [
            event(10, start, 40),
            event(12, start + 50, 30),
            event(8, start + 90, 20),
            event(40, start + 90 + 20 + 301, 60),
            event(42, start + 86_400, 50),
        ];
        let (days, sittings) = reading_curve(&events, &time);

        assert_eq!(days.len(), 2);
        assert_eq!(days[0].reading_time_sec, 150);
        assert_eq!(days[0].page, 40);
        assert_eq!(days[1].reading_time_sec, 50);
        assert_eq!(days[1].page, 42);

        assert_eq!(sittings.len(), 3);
        assert_eq!(sittings[0].start_page, 8);
        assert_eq!(sittings[0].end_page, 12);
        assert_eq!(sittings[0].duration_sec, 90);
        assert_eq!(sittings[1].start_page, 40);
        assert_eq!(sittings[1].end_page, 40);
        assert_eq!(sittings[2].start_page, 42);
    }
}
