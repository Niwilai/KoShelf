//! Reading-time distributions. No additional device files or persistent state.
use super::Companion;
use crate::shelf::time_config::TimeConfig;
use crate::source::koreader::types::StatisticsData;
use crate::store::sqlite::repo::rows::ReadingTasteMetadata;
use chrono::{DateTime, Datelike, Duration, Local, NaiveDate, Timelike, Utc};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, HashMap};

#[derive(Clone, Copy, Default, Deserialize)]
pub enum InsightsRange {
    #[serde(rename = "30")]
    Month,
    #[default]
    #[serde(rename = "90")]
    Quarter,
    #[serde(rename = "365")]
    Year,
    #[serde(rename = "all")]
    All,
}

#[derive(Default, Deserialize)]
pub struct InsightsQuery {
    #[serde(default)]
    pub range: InsightsRange,
}

#[derive(Debug, Serialize)]
pub struct TasteBucket {
    /// None means missing metadata, not a genre/author literally called "Unknown".
    pub label: Option<String>,
    pub reading_time_sec: f64,
}

#[derive(Debug, Serialize)]
pub struct ReadingInsights {
    pub from_day: Option<String>,
    pub to_day: String,
    pub timezone: String,
    pub day_start: String,
    pub total_reading_time_sec: i64,
    pub books_read: usize,
    /// Monday first; each row contains actual local clock hours 00–23.
    pub hours: [[i64; 24]; 7],
    pub authors: Vec<TasteBucket>,
    pub genres: Vec<TasteBucket>,
    pub languages: Vec<TasteBucket>,
    pub series: Vec<TasteBucket>,
}

impl Companion {
    pub async fn reading_insights(&self, range: InsightsRange) -> anyhow::Result<ReadingInsights> {
        let metadata = self.repo.reading_taste_metadata().await?;
        let reading = self.reading.get();
        Ok(compute_insights(
            reading.as_ref().map(|r| &r.stats_data),
            &metadata,
            &self.config.time_config,
            range,
            Utc::now().timestamp(),
        ))
    }
}

type Distribution = BTreeMap<Option<String>, f64>;

fn attribute(distribution: &mut Distribution, labels: Vec<String>, seconds: i64) {
    // Trim and deduplicate within a book so repeated tags never get extra weight.
    let labels: BTreeSet<_> = labels
        .into_iter()
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty())
        .collect();
    if labels.is_empty() {
        *distribution.entry(None).or_default() += seconds as f64;
    } else {
        let share = seconds as f64 / labels.len() as f64;
        for label in labels {
            *distribution.entry(Some(label)).or_default() += share;
        }
    }
}

/// One bucket per language. `en`, `en-US`, and `eng` are English. `ger` and `deu` are German.
fn language_key(raw: &str) -> Option<String> {
    let normalized = raw.trim().replace('_', "-").to_lowercase();
    let base = normalized.split('-').next().unwrap_or("").trim();
    if base.is_empty() {
        return None;
    }
    Some(iso639_1(base).to_owned())
}

/// ISO 639-2 tags KOReader and ebook metadata use, including the bibliographic forms.
fn iso639_1(code: &str) -> &str {
    match code {
        "alb" | "sqi" => "sq",
        "ara" => "ar",
        "arm" | "hye" => "hy",
        "baq" | "eus" => "eu",
        "bul" => "bg",
        "bur" | "mya" => "my",
        "cat" => "ca",
        "chi" | "zho" => "zh",
        "cze" | "ces" => "cs",
        "dan" => "da",
        "dut" | "nld" => "nl",
        "eng" => "en",
        "est" => "et",
        "fin" => "fi",
        "fre" | "fra" => "fr",
        "geo" | "kat" => "ka",
        "ger" | "deu" => "de",
        "glg" => "gl",
        "gre" | "ell" => "el",
        "heb" => "he",
        "hin" => "hi",
        "hrv" => "hr",
        "hun" => "hu",
        "ice" | "isl" => "is",
        "ind" => "id",
        "ita" => "it",
        "jpn" => "ja",
        "kor" => "ko",
        "lat" => "la",
        "lav" => "lv",
        "lit" => "lt",
        "mac" | "mkd" => "mk",
        "mao" | "mri" => "mi",
        "may" | "msa" => "ms",
        "nor" => "no",
        "per" | "fas" => "fa",
        "pol" => "pl",
        "por" => "pt",
        "rum" | "ron" => "ro",
        "rus" => "ru",
        "slo" | "slk" => "sk",
        "slv" => "sl",
        "spa" => "es",
        "srp" => "sr",
        "swe" => "sv",
        "tha" => "th",
        "tib" | "bod" => "bo",
        "tur" => "tr",
        "ukr" => "uk",
        "vie" => "vi",
        "wel" | "cym" => "cy",
        other => other,
    }
}

fn ranked(distribution: Distribution) -> Vec<TasteBucket> {
    let mut buckets: Vec<_> = distribution
        .into_iter()
        .map(|(label, reading_time_sec)| TasteBucket {
            label,
            reading_time_sec,
        })
        .collect();
    buckets.sort_by(|a, b| {
        b.reading_time_sec
            .total_cmp(&a.reading_time_sec)
            .then_with(|| a.label.cmp(&b.label))
    });
    buckets
}

fn compute_insights(
    stats: Option<&StatisticsData>,
    metadata: &[ReadingTasteMetadata],
    time: &TimeConfig,
    range: InsightsRange,
    now: i64,
) -> ReadingInsights {
    let today = time.date_for_timestamp(now);
    let days = match range {
        InsightsRange::Month => Some(30),
        InsightsRange::Quarter => Some(90),
        InsightsRange::Year => Some(365),
        InsightsRange::All => None,
    };
    let from = days.map(|days| today - Duration::days(days - 1));
    let mut result = ReadingInsights {
        from_day: from.map(|d| d.to_string()),
        to_day: today.to_string(),
        timezone: time
            .timezone
            .map(|tz| tz.name().to_owned())
            .unwrap_or_else(|| format!("Local ({})", Local::now().offset())),
        day_start: format!(
            "{:02}:{:02}",
            time.day_start_minutes / 60,
            time.day_start_minutes % 60
        ),
        total_reading_time_sec: 0,
        books_read: 0,
        hours: [[0; 24]; 7],
        authors: vec![],
        genres: vec![],
        languages: vec![],
        series: vec![],
    };
    let Some(stats) = stats else {
        return result;
    };
    let mut per_book: HashMap<i64, i64> = HashMap::new();
    // A conservative UTC bound avoids walking old events before the selected period.
    let lower_bound = from.map(|day| {
        (day - Duration::days(2))
            .and_hms_opt(0, 0, 0)
            .unwrap()
            .and_utc()
            .timestamp()
    });
    for event in &stats.page_stats {
        if event.duration <= 0 || event.start_time >= now {
            continue;
        }
        let end = event.start_time.saturating_add(event.duration).min(now);
        let mut cursor = lower_bound.map_or(event.start_time, |bound| event.start_time.max(bound));
        let mut counted = 0;
        while cursor < end {
            let Some(utc) = DateTime::<Utc>::from_timestamp(cursor, 0) else {
                break;
            };
            let local = match time.timezone {
                Some(tz) => utc.with_timezone(&tz).fixed_offset(),
                None => utc.with_timezone(&Local).fixed_offset(),
            };
            // Minute boundaries respect fractional-hour zones, DST, and custom day starts.
            let next = cursor
                .saturating_add(60 - i64::from(local.second()))
                .min(end);
            let day: NaiveDate = time.date_for_timestamp(cursor);
            if from.is_none_or(|from| day >= from) && day <= today {
                let seconds = next - cursor;
                result.hours[day.weekday().num_days_from_monday() as usize]
                    [local.hour() as usize] += seconds;
                counted += seconds;
            }
            cursor = next;
        }
        if counted > 0 {
            *per_book.entry(event.id_book).or_default() += counted;
        }
    }
    let mut by_checksum = HashMap::new();
    for item in metadata {
        by_checksum.entry(item.id.to_lowercase()).or_insert(item);
        if let Some(md5) = &item.partial_md5_checksum {
            by_checksum.entry(md5.to_lowercase()).or_insert(item);
        }
    }
    let stat_books: HashMap<_, _> = stats.books.iter().map(|book| (book.id, book)).collect();
    let (mut authors, mut genres, mut languages, mut series) = (
        Distribution::new(),
        Distribution::new(),
        Distribution::new(),
        Distribution::new(),
    );
    result.books_read = per_book.len();
    for (id, seconds) in per_book {
        result.total_reading_time_sec += seconds;
        let stat_book = stat_books.get(&id);
        let item = stat_book.and_then(|book| by_checksum.get(&book.md5.to_lowercase()));
        let author_names = item.map(|m| m.authors_json.0.clone()).unwrap_or_else(|| {
            stat_book
                .map(|b| vec![b.authors.clone()])
                .unwrap_or_default()
        });
        attribute(&mut authors, author_names, seconds);
        attribute(
            &mut genres,
            item.map(|m| m.subjects_json.0.clone()).unwrap_or_default(),
            seconds,
        );
        attribute(
            &mut languages,
            item.and_then(|m| m.language.clone())
                .and_then(|s| language_key(&s))
                .into_iter()
                .collect(),
            seconds,
        );
        attribute(
            &mut series,
            item.and_then(|m| m.series_json.as_ref())
                .map(|s| vec![s.name.clone()])
                .unwrap_or_default(),
            seconds,
        );
    }
    result.authors = ranked(authors);
    result.genres = ranked(genres);
    result.languages = ranked(languages);
    result.series = ranked(series);
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::server::api::responses::library::LibrarySeries;
    use crate::source::koreader::types::{PageStat, StatBook};
    use sqlx::types::Json;

    fn ts(value: &str) -> i64 {
        DateTime::parse_from_rfc3339(value).unwrap().timestamp()
    }
    fn statistics(events: Vec<(i64, &str, i64)>) -> StatisticsData {
        StatisticsData {
            books: (1..=2)
                .map(|id| StatBook {
                    id,
                    title: format!("Book {id}"),
                    authors: "Fallback author".into(),
                    notes: None,
                    last_open: None,
                    highlights: None,
                    pages: None,
                    md5: format!("MD5-{id}"),
                    content_type: None,
                    total_read_time: None,
                    total_read_pages: None,
                    completions: None,
                })
                .collect(),
            page_stats: events
                .into_iter()
                .map(|(id_book, start, duration)| PageStat {
                    id_book,
                    page: 1,
                    start_time: ts(start),
                    duration,
                })
                .collect(),
            stats_by_md5: HashMap::new(),
        }
    }
    fn metadata() -> Vec<ReadingTasteMetadata> {
        vec![ReadingTasteMetadata {
            id: "local-id".into(),
            partial_md5_checksum: Some("md5-1".into()),
            authors_json: Json(vec![" Alice ".into(), "Bob".into(), "Alice".into()]),
            subjects_json: Json(vec!["Fiction".into(), "Adventure".into()]),
            language: Some("EN_us".into()),
            series_json: Some(Json(LibrarySeries {
                name: "A series".into(),
                index: None,
            })),
        }]
    }
    fn check_totals(result: &ReadingInsights, expected: i64) {
        assert_eq!(result.total_reading_time_sec, expected);
        assert_eq!(result.hours.iter().flatten().sum::<i64>(), expected);
        for buckets in [
            &result.authors,
            &result.genres,
            &result.languages,
            &result.series,
        ] {
            assert!(
                (buckets.iter().map(|b| b.reading_time_sec).sum::<f64>() - expected as f64).abs()
                    < 0.001
            );
        }
    }

    #[test]
    fn splits_clock_hours_and_attributes_each_second_once() {
        let stats = statistics(vec![
            (1, "2026-12-07T10:59:30Z", 120),
            (2, "2026-12-07T11:10:00Z", 60),
        ]);
        let result = compute_insights(
            Some(&stats),
            &metadata(),
            &TimeConfig::new(Some(chrono_tz::UTC), 0),
            InsightsRange::Quarter,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 180);
        assert_eq!(result.hours[0][10], 30);
        assert_eq!(result.hours[0][11], 150);
        assert_eq!(result.books_read, 2);
        assert_eq!(
            result
                .authors
                .iter()
                .find(|b| b.label.as_deref() == Some("Alice"))
                .unwrap()
                .reading_time_sec,
            60.0
        );
        assert_eq!(
            result
                .genres
                .iter()
                .find(|b| b.label.is_none())
                .unwrap()
                .reading_time_sec,
            60.0
        );
        assert_eq!(
            result
                .languages
                .iter()
                .find(|b| b.label.as_deref() == Some("en"))
                .unwrap()
                .reading_time_sec,
            120.0
        );
    }

    #[test]
    fn clips_range_boundary_future_and_non_reading_events() {
        let stats = statistics(vec![
            (1, "2026-11-09T23:59:30Z", 60), // 30 seconds in the last 30 days
            (1, "2026-12-09T11:59:30Z", 90), // only 30 seconds before now
            (1, "2026-12-09T13:00:00Z", 60),
            (1, "2026-12-08T10:00:00Z", 0),
            (1, "2026-12-08T10:00:00Z", -60),
        ]);
        let result = compute_insights(
            Some(&stats),
            &[],
            &TimeConfig::new(Some(chrono_tz::UTC), 0),
            InsightsRange::Month,
            ts("2026-12-09T12:00:00Z"),
        );
        assert_eq!(result.from_day.as_deref(), Some("2026-11-10"));
        check_totals(&result, 60);
    }

    #[test]
    fn custom_day_start_changes_weekday_but_keeps_clock_hour() {
        let stats = statistics(vec![(1, "2026-12-08T03:29:30Z", 60)]); // Berlin 04:29–04:30
        let result = compute_insights(
            Some(&stats),
            &[],
            &TimeConfig::new(Some(chrono_tz::Europe::Berlin), 270),
            InsightsRange::All,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 60);
        assert_eq!(result.hours[0][4], 30); // Monday reading day
        assert_eq!(result.hours[1][4], 30); // Tuesday reading day
    }

    #[test]
    fn daylight_saving_skips_and_repeats_clock_hours_without_losing_time() {
        let time = TimeConfig::new(Some(chrono_tz::Europe::Berlin), 0);
        let spring = statistics(vec![(1, "2026-03-29T00:59:30Z", 120)]);
        let result = compute_insights(
            Some(&spring),
            &[],
            &time,
            InsightsRange::All,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 120);
        assert_eq!(result.hours[6][1], 30);
        assert_eq!(result.hours[6][2], 0);
        assert_eq!(result.hours[6][3], 90);
        let autumn = statistics(vec![(1, "2026-10-25T00:59:30Z", 120)]);
        let result = compute_insights(
            Some(&autumn),
            &[],
            &time,
            InsightsRange::All,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 120);
        assert_eq!(result.hours[6][2], 120);
    }

    #[test]
    fn fractional_timezones_and_empty_history() {
        let time = TimeConfig::new(Some(chrono_tz::Asia::Kathmandu), 0);
        let stats = statistics(vec![(1, "2026-12-07T10:14:30Z", 60)]);
        let result = compute_insights(
            Some(&stats),
            &[],
            &time,
            InsightsRange::Quarter,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 60);
        assert_eq!(result.hours[0][15], 30);
        assert_eq!(result.hours[0][16], 30);
        let result = compute_insights(
            None,
            &[],
            &time,
            InsightsRange::Quarter,
            ts("2026-12-09T12:00:00Z"),
        );
        check_totals(&result, 0);
        assert_eq!(result.books_read, 0);
    }

    fn language_metadata(md5: &str, language: &str) -> ReadingTasteMetadata {
        ReadingTasteMetadata {
            id: md5.into(),
            partial_md5_checksum: Some(md5.into()),
            authors_json: Json(vec!["Author".into()]),
            subjects_json: Json(vec![]),
            language: Some(language.into()),
            series_json: None,
        }
    }

    #[test]
    fn regional_and_bibliographic_codes_share_one_language() {
        assert_eq!(language_key("EN_us").as_deref(), Some("en"));
        assert_eq!(language_key("en-GB").as_deref(), Some("en"));
        assert_eq!(language_key("eng").as_deref(), Some("en"));
        assert_eq!(language_key("ger").as_deref(), Some("de"));
        assert_eq!(language_key("deu").as_deref(), Some("de"));
        assert_eq!(language_key("de_DE").as_deref(), Some("de"));
        assert_eq!(language_key("   "), None);

        let stats = statistics(vec![
            (1, "2026-12-07T10:00:00Z", 80),
            (2, "2026-12-07T10:00:00Z", 40),
        ]);
        let time = TimeConfig::new(Some(chrono_tz::UTC), 0);
        let now = ts("2026-12-09T12:00:00Z");
        let english = compute_insights(
            Some(&stats),
            &[
                language_metadata("md5-1", "eng"),
                language_metadata("md5-2", "EN_us"),
            ],
            &time,
            InsightsRange::All,
            now,
        );
        assert_eq!(english.languages.len(), 1);
        assert_eq!(english.languages[0].label.as_deref(), Some("en"));
        assert_eq!(english.languages[0].reading_time_sec, 120.0);

        let german = compute_insights(
            Some(&stats),
            &[
                language_metadata("md5-1", "ger"),
                language_metadata("md5-2", "de_DE"),
            ],
            &time,
            InsightsRange::All,
            now,
        );
        assert_eq!(german.languages.len(), 1);
        assert_eq!(german.languages[0].label.as_deref(), Some("de"));
        assert_eq!(german.languages[0].reading_time_sec, 120.0);
    }

    #[tokio::test]
    async fn repository_reads_metadata_for_insights() {
        use crate::store::sqlite::repo::tests::{sample_item, test_repo};
        let repo = test_repo().await;
        let mut item = sample_item("md5-1");
        item.subjects_json = r#"["Fiction","Adventure"]"#.into();
        item.series_json = Some(r#"{"name":"A series"}"#.into());
        repo.upsert_item(&item).await.unwrap();
        let rows = repo.reading_taste_metadata().await.unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].subjects_json.0, vec!["Fiction", "Adventure"]);
        assert_eq!(rows[0].series_json.as_ref().unwrap().name, "A series");
    }
}
