use super::review::{ReviewAction, record_review};
use super::sync::{LiveSync, run_command};
use crate::store::sqlite::{open_koshelf_pool, run_koshelf_migrations};
use chrono::NaiveDate;
use std::sync::Arc;
use tokio::sync::Mutex;

#[tokio::test]
async fn review_schedule_survives_restart_and_duplicate_clicks() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("koshelf.sqlite");
    let pool = open_koshelf_pool(&path).await.unwrap();
    run_koshelf_migrations(&pool).await.unwrap();
    let today = NaiveDate::from_ymd_opt(2026, 12, 9).unwrap();
    record_review(&pool, "a", ReviewAction::Remembered, today)
        .await
        .unwrap();
    record_review(&pool, "a", ReviewAction::Remembered, today)
        .await
        .unwrap();
    let row: (String, i64) = sqlx::query_as(
        "SELECT due_day, interval_days FROM highlight_reviews WHERE annotation_id = 'a'",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(row, ("2026-12-16".into(), 7));
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM highlight_review_events")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(count, 1);
    pool.close().await;
    let pool = open_koshelf_pool(&path).await.unwrap();
    run_koshelf_migrations(&pool).await.unwrap();
    record_review(
        &pool,
        "a",
        ReviewAction::Remembered,
        today + chrono::Duration::days(7),
    )
    .await
    .unwrap();
    let interval: i64 =
        sqlx::query_scalar("SELECT interval_days FROM highlight_reviews WHERE annotation_id = 'a'")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(interval, 14);
    record_review(&pool, "b", ReviewAction::Again, today)
        .await
        .unwrap();
    let due: String =
        sqlx::query_scalar("SELECT due_day FROM highlight_reviews WHERE annotation_id = 'b'")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(due, "2026-12-10");
    record_review(&pool, "c", ReviewAction::Hide, today)
        .await
        .unwrap();
    record_review(&pool, "c", ReviewAction::Restore, today)
        .await
        .unwrap();
    let row: (bool, String) =
        sqlx::query_as("SELECT hidden, due_day FROM highlight_reviews WHERE annotation_id = 'c'")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(row, (false, "2026-12-10".into()));
}

#[tokio::test]
async fn sync_captures_output_and_distinguishes_failure() {
    let live = Arc::new(Mutex::new(LiveSync::default()));
    run_command("printf 'books copied'; printf 'warning' >&2", live.clone())
        .await
        .unwrap();
    let output = live.lock().await.output.clone();
    assert!(output.contains("books copied"));
    assert!(output.contains("warning"));
    assert!(
        run_command("printf 'Kindle unreachable'; exit 69", live.clone())
            .await
            .is_err()
    );
    assert!(live.lock().await.output.contains("Kindle unreachable"));
    run_command("test \"$KOSHELF_MANAGED_SYNC\" = 1", live)
        .await
        .unwrap();
}

async fn fixture(command: Option<String>) -> (tempfile::TempDir, Arc<super::Companion>) {
    use crate::store::memory::{ReadingDataStore, SiteStore, UpdateNotifier};
    let dir = tempfile::tempdir().unwrap();
    let pool = open_koshelf_pool(&dir.path().join("koshelf.sqlite"))
        .await
        .unwrap();
    run_koshelf_migrations(&pool).await.unwrap();
    let config = crate::pipeline::rebuild::tests::test_config(dir.path(), None);
    std::fs::create_dir_all(&config.library_paths[0]).unwrap();
    let companion = super::Companion::new(
        pool,
        config,
        crate::store::sqlite::repo::tests::test_repo().await,
        Arc::new(SiteStore::new()),
        Arc::new(ReadingDataStore::new()),
        UpdateNotifier::new("test", "now"),
        command,
    )
    .await
    .unwrap();
    (dir, companion)
}

#[tokio::test]
async fn review_queue_keeps_schedule_when_ingest_replaces_annotation_ids() {
    use super::review::review_key;
    use crate::store::sqlite::repo::tests::{sample_annotation, sample_item};
    let (_dir, c) = fixture(None).await;
    c.repo.upsert_item(&sample_item("book")).await.unwrap();
    let mut annotations: Vec<_> = (0..8)
        .map(|i| {
            let mut a = sample_annotation("book", "highlight", i);
            a.drawer = Some("lighten".into());
            a.pos0 = Some(format!("/body/p[{i}]/text().0"));
            a.pos1 = Some(format!("/body/p[{i}]/text().20"));
            a
        })
        .collect();
    annotations.push(sample_annotation("book", "bookmark", 8));
    c.repo
        .replace_annotations("book", &annotations)
        .await
        .unwrap();
    let queue = c.review_queue(false).await.unwrap();
    assert_eq!(queue.items.len(), 5);
    assert_eq!(queue.total_due, 8);
    let key = review_key(&queue.items[0]);
    record_review(
        &c.pool,
        &key,
        ReviewAction::Remembered,
        c.config.time_config.today_date(),
    )
    .await
    .unwrap();
    for a in &mut annotations {
        a.id = uuid::Uuid::new_v4().to_string();
        a.note = Some("edited note".into());
        a.pageno = Some(99); // Reflow may change page numbers without moving the highlight.
    }
    c.repo
        .replace_annotations("book", &annotations)
        .await
        .unwrap();
    let queue = c.review_queue(false).await.unwrap();
    assert_eq!(queue.reviewed_today, 1);
    assert_eq!(queue.items.len(), 4);
    assert_eq!(queue.total_due, 7);
    assert!(queue.items.iter().all(|a| review_key(a) != key));
    for a in queue.items {
        record_review(
            &c.pool,
            &review_key(&a),
            ReviewAction::Hide,
            c.config.time_config.today_date(),
        )
        .await
        .unwrap();
    }
    let queue = c.review_queue(false).await.unwrap();
    assert_eq!(queue.reviewed_today, 5);
    assert!(queue.items.is_empty());
    assert_eq!(c.review_queue(true).await.unwrap().items.len(), 4);
}

#[tokio::test]
async fn sync_runs_are_exclusive_and_failures_preserve_last_success() {
    let (_dir, c) = fixture(Some("sleep 0.05; printf 'copied'".into())).await;
    c.start_sync().await.unwrap();
    assert!(c.start_sync().await.is_err());
    async fn wait(c: &super::Companion) {
        tokio::time::timeout(std::time::Duration::from_secs(10), async {
            while c.live.lock().await.running {
                tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            }
        })
        .await
        .unwrap();
    }
    wait(&c).await;
    let overview = serde_json::to_value(c.sync_overview().await.unwrap()).unwrap();
    assert_eq!(overview["history"][0]["status"], "succeeded", "{overview}");
    let success = overview["last_success_at"].clone();
    // A new server instance also exercises persisted sync history.
    let failed = super::Companion::new(
        c.pool.clone(),
        c.config.clone(),
        c.repo.clone(),
        c.site.clone(),
        c.reading.clone(),
        c.notifier.clone(),
        Some("echo offline >&2; exit 69".into()),
    )
    .await
    .unwrap();
    failed.start_sync().await.unwrap();
    wait(&failed).await;
    let overview = serde_json::to_value(failed.sync_overview().await.unwrap()).unwrap();
    assert_eq!(overview["last_success_at"], success);
    assert_eq!(overview["history"][0]["status"], "failed");
    assert!(
        overview["history"][0]["output"]
            .as_str()
            .unwrap()
            .contains("offline")
    );
    let (_, unconfigured) = fixture(None).await;
    assert!(unconfigured.start_sync().await.is_err());
}

#[tokio::test]
async fn list_and_manual_collections_include_estimates_and_highlight_counts() {
    use crate::store::sqlite::repo::tests::{sample_item, test_repo};
    let repo = test_repo().await;
    let mut item = sample_item("book");
    item.progress_percentage = Some(0.75);
    item.total_reading_time_sec = Some(3600);
    item.highlight_count = 2;
    repo.upsert_item(&item).await.unwrap();
    let items = repo.list_items(&Default::default()).await.unwrap();
    assert_eq!(items[0].estimated_remaining_seconds, Some(1200.0));
    assert_eq!(items[0].highlight_count, 2);
    item.progress_percentage = Some(0.0);
    repo.upsert_item(&item).await.unwrap();
    assert!(
        repo.list_items(&Default::default()).await.unwrap()[0]
            .estimated_remaining_seconds
            .is_none()
    );
}
