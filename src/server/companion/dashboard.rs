use super::{
    Companion,
    review::{is_highlight, review_key},
};
use crate::server::api::responses::{library::AllAnnotationsEntry, reading::ReadingStreaks};
use crate::shelf::statistics::summary::compute_streaks;
use anyhow::Result;
use chrono::{Duration, NaiveDate};
use serde::Serialize;
use std::collections::{HashMap, HashSet};

#[derive(Serialize)]
pub struct DashboardData {
    pub day: String,
    pub has_reading_data: bool,
    pub streaks: ReadingStreaks,
    pub week: Vec<ReadingDay>,
    pub quote: Option<AllAnnotationsEntry>,
}

#[derive(Serialize)]
pub struct ReadingDay {
    pub day: String,
    pub reading_time_sec: i64,
}

impl Companion {
    pub async fn dashboard(&self) -> Result<DashboardData> {
        let today = self.config.time_config.today_date();
        let mut daily = HashMap::<NaiveDate, i64>::new();
        if let Some(reading) = self.reading.get() {
            for stat in &reading.stats_data.page_stats {
                let day = self.config.time_config.date_for_timestamp(stat.start_time);
                if stat.duration > 0 && day <= today {
                    *daily.entry(day).or_default() += stat.duration;
                }
            }
        }
        Ok(DashboardData {
            day: today.to_string(),
            has_reading_data: !daily.is_empty(),
            streaks: compute_streaks(&daily, today),
            week: (0..7)
                .rev()
                .map(|offset| {
                    let day = today - Duration::days(offset);
                    ReadingDay {
                        day: day.to_string(),
                        reading_time_sec: daily.get(&day).copied().unwrap_or(0),
                    }
                })
                .collect(),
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
