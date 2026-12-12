//! One yearly reading target, shared by every browser that uses this server.

use anyhow::Result;
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, PartialEq, Eq)]
pub struct ReadingGoal {
    pub target: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct ReadingGoalUpdate {
    pub target: i64,
}

pub fn parse_target(target: i64) -> Result<i64, ()> {
    if (1..=999).contains(&target) {
        Ok(target)
    } else {
        Err(())
    }
}

pub async fn get_goal(pool: &SqlitePool) -> Result<ReadingGoal> {
    let target: Option<i64> = sqlx::query_scalar("SELECT target FROM reading_goal WHERE id = 1")
        .fetch_optional(pool)
        .await?;
    Ok(ReadingGoal { target })
}

impl super::Companion {
    pub async fn reading_goal(&self) -> Result<ReadingGoal> {
        get_goal(&self.pool).await
    }

    pub async fn set_reading_goal(&self, target: i64) -> Result<ReadingGoal> {
        set_goal(&self.pool, target).await
    }
}

pub async fn set_goal(pool: &SqlitePool, target: i64) -> Result<ReadingGoal> {
    sqlx::query(
        "INSERT INTO reading_goal (id, target) VALUES (1, ?)
         ON CONFLICT(id) DO UPDATE SET target = excluded.target",
    )
    .bind(target)
    .execute(pool)
    .await?;
    Ok(ReadingGoal {
        target: Some(target),
    })
}
