use super::goal::{get_goal, parse_target, set_goal};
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
async fn reading_goal_is_one_shared_number() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("koshelf.sqlite");
    let pool = open_koshelf_pool(&path).await.unwrap();
    run_koshelf_migrations(&pool).await.unwrap();
    assert_eq!(get_goal(&pool).await.unwrap().target, None);
    assert!(parse_target(0).is_err());
    assert!(parse_target(1000).is_err());
    set_goal(&pool, parse_target(12).unwrap()).await.unwrap();
    assert_eq!(get_goal(&pool).await.unwrap().target, Some(12));
    set_goal(&pool, parse_target(20).unwrap()).await.unwrap();
    pool.close().await;
    let pool = open_koshelf_pool(&path).await.unwrap();
    run_koshelf_migrations(&pool).await.unwrap();
    assert_eq!(get_goal(&pool).await.unwrap().target, Some(20));
}

#[tokio::test]
async fn sidecar_edit_keeps_the_original_checksum_and_blocks_pull() {
    let (_dir, c) = fixture(Some("echo should-not-run".into())).await;
    let root = c.config.library_paths[0].clone();
    let file = root.join("Book.sdr/metadata.epub.lua");
    std::fs::create_dir_all(file.parent().unwrap()).unwrap();
    std::fs::write(&file, b"return { edited = 1 }").unwrap();
    super::sidecar_send::note_sidecar_edit(
        &c.pool,
        &c.config.library_paths,
        b"return { edited = 1 }",
        &file,
    )
    .await
    .unwrap();
    let empty: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sidecar_sends")
        .fetch_one(&c.pool)
        .await
        .unwrap();
    assert_eq!(empty, 0);
    std::fs::write(&file, b"return { edited = 2 }").unwrap();
    super::sidecar_send::note_sidecar_edit(&c.pool, &c.config.library_paths, b"return {}", &file)
        .await
        .unwrap();
    std::fs::write(&file, b"return { edited = 3 }").unwrap();
    super::sidecar_send::note_sidecar_edit(
        &c.pool,
        &c.config.library_paths,
        b"return { edited = 2 }",
        &file,
    )
    .await
    .unwrap();
    let row: (String, String) = sqlx::query_as(
        "SELECT base_md5, edited_md5 FROM sidecar_sends WHERE relative_path = 'Book.sdr/metadata.epub.lua'",
    )
    .fetch_one(&c.pool)
    .await
    .unwrap();
    assert_eq!(row.0, super::sidecar_send::content_md5(b"return {}"));
    assert_eq!(
        row.1,
        super::sidecar_send::content_md5(b"return { edited = 3 }")
    );
    let overview = serde_json::to_value(c.sync_overview().await.unwrap()).unwrap();
    assert_eq!(overview["pending_sends"], 1);
    assert_eq!(overview["send_configured"], false);
    assert_eq!(overview["bookorbit_configured"], false);
    assert!(c.start_sync().await.is_err());
    let runs: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sync_runs")
        .fetch_one(&c.pool)
        .await
        .unwrap();
    assert_eq!(runs, 0);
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
        None,
        None,
    )
    .await
    .unwrap();
    (dir, companion)
}

#[tokio::test]
async fn related_books_stay_empty_without_a_finished_or_halfway_book() {
    let (_dir, companion) = fixture(None).await;
    let related = companion.related_books().await.unwrap();
    assert!(related.books.is_empty());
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
        None,
        None,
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

#[tokio::test]
async fn daily_quote_persists_across_imports_and_rotates_without_repeating_yesterday() {
    use super::review::{ReviewAction, record_review, review_key};
    use crate::store::sqlite::repo::tests::{sample_annotation, sample_item};
    let (_dir, c) = fixture(None).await;
    let today = NaiveDate::from_ymd_opt(2026, 12, 9).unwrap();
    assert!(c.daily_quote(today).await.unwrap().is_none());
    c.repo.upsert_item(&sample_item("book")).await.unwrap();
    let mut annotations: Vec<_> = (0..3)
        .map(|i| {
            let mut a = sample_annotation("book", "highlight", i);
            a.pos0 = Some(format!("/p[{i}]"));
            a.drawer = Some("lighten".into());
            a
        })
        .collect();
    annotations.push(sample_annotation("book", "bookmark", 3));
    c.repo
        .replace_annotations("book", &annotations)
        .await
        .unwrap();
    let original = review_key(&c.daily_quote(today).await.unwrap().unwrap());
    for a in &mut annotations {
        a.id = uuid::Uuid::new_v4().to_string();
    }
    let mut added = sample_annotation("book", "highlight", 4);
    added.pos0 = Some("/new".into());
    added.drawer = Some("lighten".into());
    annotations.push(added);
    c.repo
        .replace_annotations("book", &annotations)
        .await
        .unwrap();
    assert_eq!(
        review_key(&c.daily_quote(today).await.unwrap().unwrap()),
        original
    );
    let reopened = super::Companion::new(
        c.pool.clone(),
        c.config.clone(),
        c.repo.clone(),
        c.site.clone(),
        c.reading.clone(),
        c.notifier.clone(),
        None,
        None,
        None,
    )
    .await
    .unwrap();
    assert_eq!(
        review_key(&reopened.daily_quote(today).await.unwrap().unwrap()),
        original
    );
    let tomorrow = c
        .daily_quote(today + chrono::Duration::days(1))
        .await
        .unwrap()
        .unwrap();
    assert_ne!(review_key(&tomorrow), original);
    record_review(&c.pool, &original, ReviewAction::Hide, today)
        .await
        .unwrap();
    assert_ne!(
        review_key(&c.daily_quote(today).await.unwrap().unwrap()),
        original
    );
    c.repo.replace_annotations("book", &[]).await.unwrap();
    assert!(c.daily_quote(today).await.unwrap().is_none());
}

#[test]
fn dashboard_streak_counts_real_reading_and_keeps_yesterday_active() {
    use crate::shelf::statistics::summary::compute_streaks;
    use std::collections::HashMap;
    let today = NaiveDate::from_ymd_opt(2026, 12, 9).unwrap();
    let days_ago = |n| today - chrono::Duration::days(n);
    let mut days = HashMap::from([
        (days_ago(3), 60),
        (days_ago(2), 60),
        (days_ago(1), 60),
        (today, 0),
        (days_ago(-1), 120),
    ]);
    let streaks = compute_streaks(&days, today);
    assert_eq!(streaks.current.days, 3);
    assert_eq!(streaks.longest.days, 3);
    days.insert(today, 30);
    assert_eq!(compute_streaks(&days, today).current.days, 4);
    assert_eq!(compute_streaks(&days, days_ago(-3)).current.days, 0);
    assert_eq!(compute_streaks(&HashMap::new(), today).current.days, 0);
}
