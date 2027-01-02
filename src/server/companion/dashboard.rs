use super::{
    Companion,
    review::{is_highlight, review_key},
};
use crate::server::api::responses::{library::AllAnnotationsEntry, reading::ReadingStreaks};
use crate::shelf::statistics::summary::compute_streaks;
use crate::shelf::time_config::TimeConfig;
use crate::source::koreader::types::StatisticsData;
use crate::store::sqlite::repo::rows::{TimeToReadSource, WeekCoverBook};
use anyhow::Result;
use chrono::{Duration, NaiveDate};
use serde::Serialize;
use std::collections::{HashMap, HashSet};

/// Most-read books kept on each day, matching the stacked covers.
const WEEK_BOOKS_PER_DAY: usize = 3;

#[derive(Serialize)]
pub struct DashboardData {
    pub day: String,
    pub has_reading_data: bool,
    pub streaks: ReadingStreaks,
    pub week: Vec<ReadingDay>,
    /// Reading time in the seven days before `week`.
    pub previous_week_reading_time_sec: i64,
    /// Books marked reading, then unread ones, with the time each still needs.
    pub time_to_read: Vec<TimeToReadBook>,
    pub quote: Option<AllAnnotationsEntry>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct TimeToReadBook {
    pub id: String,
    pub title: String,
    pub cover_url: String,
    pub content_type: String,
    /// Progress from 0 to 100.
    pub progress: f64,
    pub seconds_left: i64,
}

#[derive(Debug, Serialize)]
pub struct ReadingDay {
    pub day: String,
    pub reading_time_sec: i64,
    /// Books read that day, most read first, at most three, library matches only.
    pub books: Vec<ReadingDayBook>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct ReadingDayBook {
    pub id: String,
    pub title: String,
    pub cover_url: String,
    pub content_type: String,
}

impl Companion {
    pub async fn dashboard(&self) -> Result<DashboardData> {
        let today = self.config.time_config.today_date();
        let covers = self.repo.week_cover_books().await?;
        let sources = self.repo.time_to_read_sources().await?;
        let reading = self.reading.get();
        let stats = reading.as_ref().map(|reading| &reading.stats_data);
        let (daily, week, previous_week_reading_time_sec) =
            build_week(stats, &covers, &self.config.time_config, today);
        Ok(DashboardData {
            day: today.to_string(),
            has_reading_data: !daily.is_empty(),
            streaks: compute_streaks(&daily, today),
            week,
            previous_week_reading_time_sec,
            time_to_read: time_to_read_books(&sources, stats),
            quote: self.daily_quote(today).await?,
        })
    }

    pub(super) async fn daily_quote(
        &self,
        today: NaiveDate,
    ) -> Result<Option<AllAnnotationsEntry>> {
        let hidden: HashSet<String> = sqlx::query_scalar::<_, String>(
            "SELECT annotation_id FROM highlight_reviews WHERE hidden = 1",
        )
        .fetch_all(&self.pool)
        .await?
        .into_iter()
        .collect();
        let mut highlights: Vec<_> = self
            .repo
            .get_all_annotations()
            .await?
            .into_iter()
            .filter(is_highlight)
            .map(|a| (review_key(&a), a))
            .filter(|(key, _)| !hidden.contains(key))
            .collect();
        if highlights.is_empty() {
            return Ok(None);
        }
        let day = today.to_string();
        // Serialize first-visit selection across concurrent browsers. Stable keys survive rescans.
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let saved: Option<String> =
            sqlx::query_scalar("SELECT annotation_key FROM daily_quotes WHERE day = ?")
                .bind(&day)
                .fetch_optional(&mut *tx)
                .await?;
        if let Some(index) = saved
            .as_ref()
            .and_then(|key| highlights.iter().position(|(id, _)| id == key))
        {
            tx.commit().await?;
            return Ok(Some(highlights.swap_remove(index).1));
        }
        let yesterday: Option<String> =
            sqlx::query_scalar("SELECT annotation_key FROM daily_quotes WHERE day = ?")
                .bind((today - Duration::days(1)).to_string())
                .fetch_optional(&mut *tx)
                .await?;
        let has_alternative = highlights
            .iter()
            .any(|(key, _)| Some(key) != yesterday.as_ref());
        // Daily hashing gives a reproducible shuffle without depending on regenerated annotation UUIDs.
        let index = highlights
            .iter()
            .enumerate()
            .filter(|(_, (key, _))| !has_alternative || Some(key) != yesterday.as_ref())
            .min_by_key(|(_, (key, _))| md5::compute(format!("{day}:{key}")).0)
            .map(|(index, _)| index)
            .expect("nonempty eligible quote set");
        let (key, quote) = highlights.swap_remove(index);
        sqlx::query("INSERT INTO daily_quotes (day, annotation_key) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET annotation_key = excluded.annotation_key")
            .bind(day).bind(key).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(Some(quote))
    }
}

fn build_week(
    stats: Option<&StatisticsData>,
    covers: &[WeekCoverBook],
    time: &TimeConfig,
    today: NaiveDate,
) -> (HashMap<NaiveDate, i64>, Vec<ReadingDay>, i64) {
    let mut daily = HashMap::<NaiveDate, i64>::new();
    let mut by_day_book = HashMap::<(NaiveDate, i64), i64>::new();
    if let Some(stats) = stats {
        for stat in &stats.page_stats {
            let day = time.date_for_timestamp(stat.start_time);
            if stat.duration > 0 && day <= today {
                *daily.entry(day).or_default() += stat.duration;
                *by_day_book.entry((day, stat.id_book)).or_default() += stat.duration;
            }
        }
    }
    let matched = match_covers(stats, covers);
    let week = (0..7)
        .rev()
        .map(|offset| {
            let day = today - Duration::days(offset);
            ReadingDay {
                day: day.to_string(),
                reading_time_sec: daily.get(&day).copied().unwrap_or(0),
                books: books_for_day(day, &by_day_book, &matched),
            }
        })
        .collect();
    let previous = (7..14)
        .map(|offset| {
            daily
                .get(&(today - Duration::days(offset)))
                .copied()
                .unwrap_or(0)
        })
        .sum();
    (daily, week, previous)
}

fn match_covers(
    stats: Option<&StatisticsData>,
    covers: &[WeekCoverBook],
) -> HashMap<i64, ReadingDayBook> {
    let mut by_checksum = HashMap::new();
    for item in covers {
        by_checksum.entry(item.id.to_lowercase()).or_insert(item);
        if let Some(md5) = &item.partial_md5_checksum {
            by_checksum.entry(md5.to_lowercase()).or_insert(item);
        }
    }
    let Some(stats) = stats else {
        return HashMap::new();
    };
    stats
        .books
        .iter()
        .filter_map(|book| {
            let item = by_checksum.get(&book.md5.to_lowercase())?;
            Some((
                book.id,
                ReadingDayBook {
                    id: item.id.clone(),
                    title: item.title.clone(),
                    cover_url: item.cover_url.clone(),
                    content_type: item.content_type.clone(),
                },
            ))
        })
        .collect()
}

/// Longest sitting the card offers. Unread books that fit inside it are preferred.
const LONGEST_SITTING_SECONDS: i64 = 2 * 60 * 60;
const SITTING_UNREAD_BOOKS: usize = 8;
const SITTING_ROWS: usize = 3;
const DEFAULT_SECONDS_PER_PAGE: f64 = 90.0;
const FASTEST_SECONDS_PER_PAGE: f64 = 20.0;
const SLOWEST_SECONDS_PER_PAGE: f64 = 360.0;
/// BookOrbit uses the book's own pace once it has this much time and progress.
const IN_BOOK_PACE_MIN_SECONDS: i64 = 30 * 60;
const IN_BOOK_PACE_MIN_PERCENTAGE: f64 = 0.5;

fn time_to_read_books(
    sources: &[TimeToReadSource],
    stats: Option<&StatisticsData>,
) -> Vec<TimeToReadBook> {
    let usual_pace = usual_pace(sources, stats);
    let mut open: Vec<(Option<&str>, TimeToReadBook)> = sources
        .iter()
        .filter(|source| source.status == "reading")
        .filter_map(|source| {
            let seconds_left = seconds_left(source, stats, usual_pace)?;
            Some((
                source.last_open_at.as_deref(),
                TimeToReadBook {
                    id: source.id.clone(),
                    title: source.title.clone(),
                    cover_url: source.cover_url.clone(),
                    content_type: source.content_type.clone(),
                    progress: progress_percent(source.progress_percentage),
                    seconds_left,
                },
            ))
        })
        .collect();
    // The most recently opened book is the one being read, so it leads the list.
    open.sort_by(|left, right| {
        right
            .0
            .cmp(&left.0)
            .then_with(|| left.1.id.cmp(&right.1.id))
    });
    let mut books: Vec<TimeToReadBook> = open.into_iter().map(|(_, book)| book).collect();

    let pace = seconds_per_page(stats);
    let mut unread: Vec<TimeToReadBook> = sources
        .iter()
        .filter(|source| source.status == "unknown")
        .filter_map(|source| {
            let pages = source.pages.filter(|pages| *pages > 0)?;
            let seconds_left = (pages as f64 * pace).round() as i64;
            (seconds_left > 0).then(|| TimeToReadBook {
                id: source.id.clone(),
                title: source.title.clone(),
                cover_url: source.cover_url.clone(),
                content_type: source.content_type.clone(),
                progress: 0.0,
                seconds_left,
            })
        })
        .collect();
    unread.sort_by(|left, right| {
        left.seconds_left
            .cmp(&right.seconds_left)
            .then_with(|| left.title.cmp(&right.title))
    });
    let short: Vec<TimeToReadBook> = unread
        .iter()
        .filter(|book| book.seconds_left <= LONGEST_SITTING_SECONDS)
        .take(SITTING_UNREAD_BOOKS)
        .cloned()
        .collect();
    let timed = books.len();
    books.extend(short.iter().cloned());
    if timed + short.len() < SITTING_ROWS {
        books.extend(
            unread
                .into_iter()
                .filter(|book| book.seconds_left > LONGEST_SITTING_SECONDS)
                .take(SITTING_ROWS),
        );
    }
    books
}

fn progress_percent(progress: Option<f64>) -> f64 {
    progress
        .filter(|value| value.is_finite())
        .map(|value| (value * 100.0).clamp(0.0, 100.0))
        .unwrap_or(0.0)
}

fn stat_book_for<'a>(
    source: &TimeToReadSource,
    stats: &'a StatisticsData,
) -> Option<&'a crate::source::koreader::types::StatBook> {
    let md5 = source
        .partial_md5_checksum
        .as_deref()
        .unwrap_or(source.id.as_str());
    crate::shelf::library::lookup_stat_book(stats, md5)
        .or_else(|| crate::shelf::library::lookup_stat_book(stats, &source.id))
}

/// Time left from the bookmark, the way BookOrbit's nightstand does it.
/// After half an hour and half a percent, the book's own time per percent sets
/// the pace. Before that, the shelf's usual pace does. A finished book has none.
fn seconds_left(
    source: &TimeToReadSource,
    stats: Option<&StatisticsData>,
    usual_pace: Option<f64>,
) -> Option<i64> {
    let percentage = progress_percent(source.progress_percentage);
    if source.progress_percentage.is_none() || percentage >= 100.0 {
        return None;
    }
    let spent = time_spent(source, stats);
    let pace = if spent >= IN_BOOK_PACE_MIN_SECONDS && percentage > IN_BOOK_PACE_MIN_PERCENTAGE {
        spent as f64 / percentage
    } else {
        usual_pace?
    };
    if !pace.is_finite() || pace <= 0.0 {
        return None;
    }
    Some((pace * (100.0 - percentage)).round() as i64)
}

fn time_spent(source: &TimeToReadSource, stats: Option<&StatisticsData>) -> i64 {
    stats
        .and_then(|stats| stat_book_for(source, stats))
        .and_then(|book| book.total_read_time)
        .or(source.total_reading_time_sec)
        .unwrap_or(0)
        .max(0)
}

/// Seconds per percent across books that already have a bookmark and recorded time.
fn usual_pace(sources: &[TimeToReadSource], stats: Option<&StatisticsData>) -> Option<f64> {
    let mut seconds = 0i64;
    let mut percentage = 0.0;
    for source in sources {
        if source.status != "reading" {
            continue;
        }
        let percent = progress_percent(source.progress_percentage);
        if source.progress_percentage.is_none() || percent <= 0.0 || percent >= 100.0 {
            continue;
        }
        let spent = time_spent(source, stats);
        if spent <= 0 {
            continue;
        }
        seconds += spent;
        percentage += percent;
    }
    (seconds > 0 && percentage > 0.0).then_some(seconds as f64 / percentage)
}

fn seconds_per_page(stats: Option<&StatisticsData>) -> f64 {
    let Some(stats) = stats else {
        return DEFAULT_SECONDS_PER_PAGE;
    };
    let mut pages = 0i64;
    let mut seconds = 0i64;
    for book in &stats.books {
        if let (Some(read_pages), Some(time)) = (book.total_read_pages, book.total_read_time) {
            if read_pages > 0 && time > 0 {
                pages += read_pages;
                seconds += time;
            }
        }
    }
    if pages <= 0 || seconds <= 0 {
        return DEFAULT_SECONDS_PER_PAGE;
    }
    let pace = seconds as f64 / pages as f64;
    if pace < FASTEST_SECONDS_PER_PAGE || pace > SLOWEST_SECONDS_PER_PAGE {
        DEFAULT_SECONDS_PER_PAGE
    } else {
        pace
    }
}

fn books_for_day(
    day: NaiveDate,
    by_day_book: &HashMap<(NaiveDate, i64), i64>,
    matched: &HashMap<i64, ReadingDayBook>,
) -> Vec<ReadingDayBook> {
    let mut ranked: Vec<(i64, i64)> = by_day_book
        .iter()
        .filter(|((book_day, _), seconds)| *book_day == day && **seconds > 0)
        .map(|((_, id_book), seconds)| (*id_book, *seconds))
        .collect();
    ranked.retain(|(id_book, _)| matched.contains_key(id_book));
    ranked.sort_by(|left, right| right.1.cmp(&left.1).then_with(|| left.0.cmp(&right.0)));
    ranked
        .into_iter()
        .filter_map(|(id_book, _)| matched.get(&id_book).cloned())
        .take(WEEK_BOOKS_PER_DAY)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::source::koreader::types::{PageStat, StatBook};

    fn day(value: &str) -> NaiveDate {
        NaiveDate::parse_from_str(value, "%Y-%m-%d").unwrap()
    }

    fn timestamp(value: &str) -> i64 {
        day(value)
            .and_hms_opt(12, 0, 0)
            .unwrap()
            .and_utc()
            .timestamp()
    }

    fn book(id: i64, md5: &str) -> StatBook {
        StatBook {
            id,
            title: md5.into(),
            authors: String::new(),
            notes: None,
            last_open: None,
            highlights: None,
            pages: None,
            md5: md5.into(),
            content_type: None,
            total_read_time: None,
            total_read_pages: None,
            completions: None,
        }
    }

    fn cover(id: &str, title: &str, md5: Option<&str>) -> WeekCoverBook {
        WeekCoverBook {
            id: id.into(),
            title: title.into(),
            cover_url: format!("/assets/covers/{id}.webp"),
            content_type: "book".into(),
            partial_md5_checksum: md5.map(str::to_string),
        }
    }

    fn stats(books: Vec<StatBook>, page_stats: Vec<PageStat>) -> StatisticsData {
        StatisticsData {
            books,
            page_stats,
            stats_by_md5: HashMap::new(),
        }
    }

    fn page(id_book: i64, date: &str, duration: i64) -> PageStat {
        PageStat {
            id_book,
            page: 1,
            start_time: timestamp(date),
            duration,
        }
    }

    #[test]
    fn week_keeps_the_most_read_books_and_the_previous_seven_days() {
        let today = day("2026-12-14");
        let stats = stats(
            vec![
                book(1, "md5-emma"),
                book(2, "md5-dune"),
                book(3, "md5-missing"),
                book(4, "local-id"),
            ],
            vec![
                page(1, "2026-12-13", 600),
                page(2, "2026-12-13", 1_800),
                page(3, "2026-12-13", 2_400),
                page(4, "2026-12-13", 300),
                page(1, "2026-12-06", 420),
                page(2, "2026-12-14", 90),
            ],
        );
        let covers = vec![
            cover("emma", "Emma", Some("md5-emma")),
            cover("dune", "Dune", Some("md5-dune")),
            cover("local-id", "Local", None),
            cover("fourth", "Fourth", Some("md5-fourth")),
        ];
        let time = TimeConfig::new(Some("UTC".parse().unwrap()), 0);
        let (_, week, previous) = build_week(Some(&stats), &covers, &time, today);

        assert_eq!(
            week.iter().map(|day| day.day.as_str()).collect::<Vec<_>>(),
            [
                "2026-12-08",
                "2026-12-09",
                "2026-12-10",
                "2026-12-11",
                "2026-12-12",
                "2026-12-13",
                "2026-12-14",
            ]
        );
        assert_eq!(week[5].reading_time_sec, 5_100);
        assert_eq!(
            week[5]
                .books
                .iter()
                .map(|book| book.title.as_str())
                .collect::<Vec<_>>(),
            ["Dune", "Emma", "Local"]
        );
        assert_eq!(week[6].books[0].title, "Dune");
        assert!(week[0].books.is_empty());
        assert_eq!(previous, 420);
    }

    fn source(
        id: &str,
        status: &str,
        progress: Option<f64>,
        last_open: Option<&str>,
        pages: Option<i64>,
    ) -> TimeToReadSource {
        TimeToReadSource {
            id: id.into(),
            title: id.into(),
            cover_url: format!("/assets/covers/{id}.webp"),
            content_type: "book".into(),
            status: status.into(),
            progress_percentage: progress,
            last_open_at: last_open.map(str::to_string),
            partial_md5_checksum: Some(id.into()),
            pages,
            total_reading_time_sec: Some(3_600),
        }
    }

    #[test]
    fn time_to_read_uses_the_bookmark_pace_and_fills_with_short_unread_books() {
        let mut current = book(1, "open");
        current.pages = Some(200);
        current.total_read_time = Some(3_600);
        // Pages logged lag the bookmark. The tile follows the bookmark, not the page log.
        current.total_read_pages = Some(40);
        let stats = StatisticsData {
            books: vec![current],
            page_stats: vec![],
            stats_by_md5: HashMap::new(),
        };
        // lookup_stat_book reads stats_by_md5, so index the book the same way the loader does.
        let mut stats = stats;
        stats.stats_by_md5 = stats
            .books
            .iter()
            .map(|book| (book.md5.clone(), book.clone()))
            .collect();
        let sources = vec![
            source("older", "reading", Some(0.4), Some("2026-12-01"), Some(200)),
            source("open", "reading", Some(0.5), Some("2026-12-20"), Some(200)),
            source("short", "unknown", None, None, Some(40)),
            source("long", "unknown", None, None, Some(400)),
            source("done", "complete", Some(1.0), Some("2026-12-10"), Some(100)),
            source("held", "abandoned", Some(0.9), Some("2026-12-21"), Some(80)),
            source("stopped", "dnf", Some(0.4), Some("2026-12-22"), Some(80)),
        ];
        let books = time_to_read_books(&sources, Some(&stats));
        assert_eq!(
            books
                .iter()
                .map(|book| book.id.as_str())
                .collect::<Vec<_>>(),
            ["open", "older", "short"]
        );
        // Half the book in one hour leaves one hour, even though only 40 pages were logged.
        assert_eq!(books[0].seconds_left, 3_600);
        assert_eq!(books[0].progress, 50.0);
        // 40 pages at the measured 90 seconds a page.
        assert_eq!(books[2].seconds_left, 3_600);
        assert_eq!(books[2].progress, 0.0);
    }

    #[test]
    fn time_to_read_uses_the_usual_pace_before_a_book_has_its_own() {
        let sources = vec![
            source(
                "started",
                "reading",
                Some(0.5),
                Some("2026-12-20"),
                Some(200),
            ),
            source("early", "reading", Some(0.1), Some("2026-12-21"), Some(200)),
        ];
        let mut sources = sources;
        sources[0].total_reading_time_sec = Some(3_600);
        sources[1].total_reading_time_sec = Some(600);
        let books = time_to_read_books(&sources, None);
        // Usual pace is 4200 seconds over 60 percent. The early book has ten minutes,
        // so it uses that pace: 70 seconds a percent times the 90 left.
        assert_eq!(books[0].id, "early");
        assert_eq!(books[0].seconds_left, 6_300);
        assert_eq!(books[1].seconds_left, 3_600);
    }
}
