use super::Companion;
use crate::server::api::responses::library::AllAnnotationsEntry;
use anyhow::Result;
use chrono::{Duration, NaiveDate};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;
use std::collections::HashMap;

pub const DAILY_GOAL: usize = 5;

#[derive(Serialize)]
pub struct ReviewQueue {
    pub items: Vec<AllAnnotationsEntry>,
    pub reviewed_today: usize,
    pub daily_goal: usize,
    pub hidden_count: usize,
    pub total_due: usize,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ReviewAction {
    Again,
    Remembered,
    Hide,
    Restore,
}

#[derive(sqlx::FromRow)]
struct ReviewState {
    annotation_id: String,
    due_day: String,
    hidden: bool,
}

pub fn is_highlight(a: &AllAnnotationsEntry) -> bool {
    a.drawer.is_some() && a.text.as_ref().is_some_and(|s| !s.trim().is_empty())
}

/// Library annotation UUIDs are regenerated on ingest. Review identity must survive that.
/// Prefer the original reading location; editing a note or highlight color keeps its schedule.
pub(super) fn review_key(a: &AllAnnotationsEntry) -> String {
    let datetime = a.datetime.as_deref().map(|value| {
        chrono::DateTime::parse_from_rfc3339(value)
            .map(|date| date.timestamp().to_string())
            .unwrap_or_else(|_| value.to_owned())
    });
    let has_position = a.pos0.is_some() || a.pos1.is_some();
    let identity = serde_json::to_string(&(
        &a.item_id,
        &a.pos0,
        &a.pos1,
        if has_position { None } else { a.pageno },
        datetime,
        if has_position {
            None
        } else {
            a.text.as_deref()
        },
    ))
    .expect("serializable highlight identity");
    format!("{:x}", md5::compute(identity))
}

impl Companion {
    pub async fn review_queue(&self, hidden: bool) -> Result<ReviewQueue> {
        let today = self.config.time_config.today_date().to_string();
        let states: HashMap<String, ReviewState> = sqlx::query_as::<_, ReviewState>(
            "SELECT annotation_id, due_day, hidden FROM highlight_reviews",
        )
        .fetch_all(&self.pool)
        .await?
        .into_iter()
        .map(|s| (s.annotation_id.clone(), s))
        .collect();
        let reviewed_today: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM highlight_review_events WHERE day = ?")
                .bind(&today)
                .fetch_one(&self.pool)
                .await?;
        let mut hidden_count = 0;
        let mut due = Vec::new();
        let mut hidden_items = Vec::new();
        for a in self
            .repo
            .get_all_annotations()
            .await?
            .into_iter()
            .filter(is_highlight)
        {
            match states.get(&review_key(&a)) {
                Some(s) if s.hidden => {
                    hidden_count += 1;
                    hidden_items.push(a);
                }
                Some(s) if s.due_day > today => {}
                _ => due.push(a),
            }
        }
        // Oldest highlights first; stable IDs break ties so the queue doesn't jump on refresh.
        due.sort_by(|a, b| (&a.datetime, review_key(a)).cmp(&(&b.datetime, review_key(b))));
        let total_due = due.len();
        due.truncate(DAILY_GOAL.saturating_sub(reviewed_today as usize));
        Ok(ReviewQueue {
            items: if hidden { hidden_items } else { due },
            reviewed_today: reviewed_today as usize,
            daily_goal: DAILY_GOAL,
            hidden_count,
            total_due,
        })
    }
}

pub async fn record_review(
    pool: &SqlitePool,
    id: &str,
    action: ReviewAction,
    today: NaiveDate,
) -> Result<()> {
    let day = today.to_string();
    let mut tx = pool.begin().await?;
    if matches!(action, ReviewAction::Restore) {
        sqlx::query("UPDATE highlight_reviews SET hidden = 0, due_day = CASE WHEN reviewed_day = ? THEN date(?, '+1 day') ELSE ? END WHERE annotation_id = ?")
            .bind(&day).bind(&day).bind(&day).bind(id).execute(&mut *tx).await?;
    } else {
        // The same click retried by a browser must not double the interval or daily count.
        let already: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM highlight_review_events WHERE annotation_id = ? AND day = ?",
        )
        .bind(id)
        .bind(&day)
        .fetch_one(&mut *tx)
        .await?;
        if already == 0 {
            let previous: Option<i64> = sqlx::query_scalar(
                "SELECT interval_days FROM highlight_reviews WHERE annotation_id = ?",
            )
            .bind(id)
            .fetch_optional(&mut *tx)
            .await?;
            let interval = match action {
                ReviewAction::Remembered => previous.unwrap_or(0).saturating_mul(2).clamp(7, 90),
                _ => 1,
            };
            let due = (today + Duration::days(interval)).to_string();
            sqlx::query("INSERT INTO highlight_reviews (annotation_id, due_day, interval_days, hidden, reviewed_day)
                VALUES (?, ?, ?, ?, ?) ON CONFLICT(annotation_id) DO UPDATE SET
                due_day = excluded.due_day, interval_days = excluded.interval_days,
                hidden = excluded.hidden, reviewed_day = excluded.reviewed_day")
                .bind(id).bind(due).bind(interval).bind(matches!(action, ReviewAction::Hide)).bind(&day)
                .execute(&mut *tx).await?;
            sqlx::query("INSERT INTO highlight_review_events (annotation_id, day) VALUES (?, ?)")
                .bind(id)
                .bind(&day)
                .execute(&mut *tx)
                .await?;
        }
    }
    tx.commit().await?;
    Ok(())
}
