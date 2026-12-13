use super::{Companion, internal};
use crate::pipeline::ingest::{load_reading_data, sync_collections, sync_library};
use crate::pipeline::media::resolve_media_dirs;
use crate::server::api::error::{ApiResponseError, ApiResult};
use crate::shelf::library::queries::LibraryListQuery;
use anyhow::{Context, Result};
use chrono::{DateTime, Utc};
use serde::Serialize;
use std::{
    collections::{HashMap, HashSet},
    process::Stdio,
    sync::Arc,
};
use tokio::{
    io::{AsyncRead, AsyncReadExt},
    sync::Mutex,
};

#[derive(Default, Clone, Serialize)]
pub(super) struct LiveSync {
    pub running: bool,
    pub phase: String,
    pub output: String,
}
#[derive(Serialize, sqlx::FromRow)]
pub struct SyncRun {
    id: i64,
    started_at: String,
    finished_at: Option<String>,
    status: String,
    direction: String,
    added: i64,
    updated: i64,
    removed: i64,
    new_highlights: i64,
    output: String,
    error: Option<String>,
}
#[derive(Serialize)]
pub struct BookOrbitBook {
    id: String,
    title: String,
    authors: Vec<String>,
}

#[derive(Serialize)]
pub struct SyncOverview {
    configured: bool,
    send_configured: bool,
    bookorbit_configured: bool,
    bookorbit_books: Vec<BookOrbitBook>,
    pending_sends: i64,
    live: LiveSync,
    last_success_at: Option<String>,
    statistics_modified_at: Option<String>,
    history: Vec<SyncRun>,
}

impl Companion {
    pub async fn sync_overview(&self) -> Result<SyncOverview> {
        let history =
            sqlx::query_as::<_, SyncRun>("SELECT * FROM sync_runs ORDER BY id DESC LIMIT 3")
                .fetch_all(&self.pool)
                .await?;
        let last_success_at: Option<String> = sqlx::query_scalar(
            "SELECT finished_at FROM sync_runs WHERE status = 'succeeded' ORDER BY id DESC LIMIT 1",
        )
        .fetch_optional(&self.pool)
        .await?
        .flatten();
        let statistics_modified_at = self
            .config
            .statistics_db_paths
            .iter()
            .filter_map(|p| p.metadata().ok()?.modified().ok())
            .max()
            .map(|t| DateTime::<Utc>::from(t).to_rfc3339());
        let pending_sends = super::sidecar_send::pending_count(&self.pool).await?;
        let bookorbit_books = self
            .repo
            .list_sidecar_positions()
            .await?
            .into_iter()
            .map(|book| BookOrbitBook {
                id: book.item_id,
                title: book.title,
                authors: book.authors_json.0,
            })
            .collect();
        Ok(SyncOverview {
            configured: self.command.is_some(),
            send_configured: self.send_command.is_some(),
            bookorbit_configured: self.bookorbit.is_some(),
            bookorbit_books,
            pending_sends,
            live: self.live.lock().await.clone(),
            last_success_at,
            statistics_modified_at,
            history,
        })
    }

    pub async fn start_sync(self: &Arc<Self>) -> ApiResult<()> {
        let command = self.command.clone().ok_or_else(|| ApiResponseError::conflict(
            "No sync command configured. Start KoShelf with --sync-command or KOSHELF_SYNC_COMMAND."))?;
        let pending = super::sidecar_send::pending_count(&self.pool)
            .await
            .map_err(|e| internal(e))?;
        if pending > 0 {
            return Err(ApiResponseError::conflict(
                "Unsent sidecar edits are waiting. Send them to the Kindle before pulling.",
            ));
        }
        let permit = self
            .gate
            .clone()
            .try_acquire_owned()
            .map_err(|_| ApiResponseError::conflict("A sync is already running."))?;
        let id = sqlx::query("INSERT INTO sync_runs (started_at, status) VALUES (?, 'running')")
            .bind(Utc::now().to_rfc3339())
            .execute(&self.pool)
            .await
            .map_err(|e| internal(e.into()))?
            .last_insert_rowid();
        *self.live.lock().await = LiveSync {
            running: true,
            phase: "transferring".into(),
            output: String::new(),
        };
        let this = self.clone();
        tokio::spawn(async move {
            let _permit = permit;
            let result = this.perform_sync(&command).await;
            let output = this.live.lock().await.output.clone();
            let (status, counts, error) = match result {
                Ok(counts) => ("succeeded", counts, None),
                Err(error) => {
                    log::error!("Sync failed: {error:#}");
                    ("failed", (0, 0, 0, 0), Some(format!("{error:#}")))
                }
            };
            if let Err(e) = sqlx::query("UPDATE sync_runs SET status = ?, finished_at = ?, added = ?, updated = ?, removed = ?, new_highlights = ?, output = ?, error = ? WHERE id = ?")
                .bind(status).bind(Utc::now().to_rfc3339()).bind(counts.0).bind(counts.1).bind(counts.2).bind(counts.3)
                .bind(output).bind(error).bind(id).execute(&this.pool).await {
                log::error!("Could not save sync result: {e}");
            }
            let mut live = this.live.lock().await;
            live.running = false;
            live.phase = "idle".into();
            this.notifier.publish(this.config.time_config.now_rfc3339());
        });
        Ok(())
    }

    pub async fn start_send(self: &Arc<Self>) -> ApiResult<()> {
        let command = self.send_command.clone().ok_or_else(|| {
            ApiResponseError::conflict(
                "No send command configured. Start KoShelf with --send-command or KOSHELF_SEND_COMMAND.",
            )
        })?;
        let permit = self
            .gate
            .clone()
            .try_acquire_owned()
            .map_err(|_| ApiResponseError::conflict("A sync is already running."))?;
        let id = sqlx::query(
            "INSERT INTO sync_runs (started_at, status, direction) VALUES (?, 'running', 'send')",
        )
        .bind(Utc::now().to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| internal(e.into()))?
        .last_insert_rowid();
        *self.live.lock().await = LiveSync {
            running: true,
            phase: "sending".into(),
            output: String::new(),
        };
        let this = self.clone();
        tokio::spawn(async move {
            let _permit = permit;
            let result = this.perform_send(&command).await;
            let output = this.live.lock().await.output.clone();
            let (status, error) = match result {
                Ok(()) => ("succeeded", None),
                Err(error) => {
                    log::error!("Send failed: {error:#}");
                    ("failed", Some(format!("{error:#}")))
                }
            };
            if let Err(e) = sqlx::query("UPDATE sync_runs SET status = ?, finished_at = ?, output = ?, error = ? WHERE id = ?")
                .bind(status)
                .bind(Utc::now().to_rfc3339())
                .bind(output)
                .bind(error)
                .bind(id)
                .execute(&this.pool)
                .await
            {
                log::error!("Could not save send result: {e}");
            }
            let mut live = this.live.lock().await;
            live.running = false;
            live.phase = "idle".into();
            this.notifier.publish(this.config.time_config.now_rfc3339());
        });
        Ok(())
    }

    async fn snapshot(&self) -> Result<(HashMap<String, String>, HashSet<String>)> {
        let mut items: HashMap<String, String> = self
            .repo
            .list_items(&LibraryListQuery::default())
            .await?
            .into_iter()
            .map(|item| Ok((item.id.clone(), serde_json::to_string(&item)?)))
            .collect::<Result<_>>()?;
        let mut annotations = self.repo.get_all_annotations().await?;
        annotations.sort_by_key(super::review::review_key);
        let highlights = annotations
            .iter()
            .filter(|a| super::review::is_highlight(a))
            .map(super::review::review_key)
            .collect();
        for annotation in annotations {
            if let Some(item) = items.get_mut(&annotation.item_id) {
                item.push_str(&serde_json::to_string(&(
                    &annotation.text,
                    &annotation.note,
                    &annotation.color,
                    &annotation.drawer,
                    &annotation.pos0,
                    &annotation.pos1,
                    annotation.pageno,
                ))?);
            }
        }
        Ok((items, highlights))
    }

    async fn perform_send(self: &Arc<Self>, command: &str) -> Result<()> {
        let library = self
            .config
            .library_paths
            .first()
            .context("No library path is configured")?
            .to_string_lossy()
            .into_owned();
        let db = self
            .config
            .runtime_data_policy
            .koshelf_db_path()
            .context("No KoShelf database path is configured")?
            .to_string_lossy()
            .into_owned();
        run_command_with_env(
            command,
            self.live.clone(),
            &[
                ("KOSHELF_LIBRARY_PATH", library.as_str()),
                ("KOSHELF_DB", db.as_str()),
            ],
        )
        .await
    }

    async fn perform_sync(self: &Arc<Self>, command: &str) -> Result<(i64, i64, i64, i64)> {
        let pending = super::sidecar_send::pending_count(&self.pool).await?;
        anyhow::ensure!(
            pending == 0,
            "Unsent sidecar edits are waiting. Send them to the Kindle before pulling."
        );
        let (before, before_highlights) = self.snapshot().await?;
        {
            // Watcher rebuilds must not ingest a half-transferred snapshot.
            let _transfer = self.repo.lifecycle_gate.lock().await;
            run_command(command, self.live.clone()).await?;
        }
        self.live.lock().await.phase = "indexing".into();
        // Parsing and cloud-backed document reads can block: leave the HTTP runtime responsive.
        let this = self.clone();
        let runtime = tokio::runtime::Handle::current();
        tokio::task::spawn_blocking(move || runtime.block_on(this.refresh_library())).await??;
        let (after, after_highlights) = self.snapshot().await?;
        let added = after.keys().filter(|id| !before.contains_key(*id)).count() as i64;
        let removed = before.keys().filter(|id| !after.contains_key(*id)).count() as i64;
        let updated = after
            .iter()
            .filter(|(id, item)| before.get(*id).is_some_and(|old| old != *item))
            .count() as i64;
        Ok((
            added,
            updated,
            removed,
            after_highlights.difference(&before_highlights).count() as i64,
        ))
    }

    async fn refresh_library(&self) -> Result<()> {
        let media = resolve_media_dirs(&self.config.output_dir);
        let update = sync_library(&self.config, &self.repo, &media)
            .await
            .context("Transfer finished, but the library refresh failed")?;
        if let Some(stats) = update.ingest_stats {
            anyhow::ensure!(
                stats.errors == 0,
                "Transfer finished, but {} library items could not be refreshed. See the KoShelf server log.",
                stats.errors
            );
        }
        sync_collections(&self.config, &self.repo)
            .await
            .context("Could not refresh collections")?;
        for path in &self.config.statistics_db_paths {
            anyhow::ensure!(
                path.exists(),
                "Statistics file is missing after sync: {}",
                path.display()
            );
        }
        if let Some(data) = load_reading_data(&self.config, &self.repo)
            .await
            .context("Could not refresh statistics")?
        {
            self.reading.replace(data);
        }
        if let Some(current) = self.site.get() {
            let mut site = (*current).clone();
            let (books, comics) = self.repo.query_content_type_flags().await?;
            site.capabilities.has_books = books;
            site.capabilities.has_comics = comics;
            site.capabilities.has_collections = self.repo.collections_exist().await?;
            site.capabilities.has_reading_data = self
                .reading
                .get()
                .is_some_and(|d| !d.stats_data.page_stats.is_empty());
            self.site.replace(site);
        }
        Ok(())
    }
}

async fn capture(
    mut reader: impl AsyncRead + Unpin,
    live: Arc<Mutex<LiveSync>>,
) -> std::io::Result<()> {
    let mut buffer = [0u8; 2048];
    loop {
        let n = reader.read(&mut buffer).await?;
        if n == 0 {
            return Ok(());
        }
        let mut state = live.lock().await;
        state
            .output
            .push_str(&String::from_utf8_lossy(&buffer[..n]));
        // Bound memory and the persisted log even for very verbose transfer commands.
        if state.output.len() > 16_384 {
            let mut start = state.output.len() - 16_384;
            while !state.output.is_char_boundary(start) {
                start += 1;
            }
            state.output.drain(..start);
        }
    }
}

pub(super) async fn run_command(command: &str, live: Arc<Mutex<LiveSync>>) -> Result<()> {
    run_command_with_env(command, live, &[]).await
}

async fn run_command_with_env(
    command: &str,
    live: Arc<Mutex<LiveSync>>,
    extra: &[(&str, &str)],
) -> Result<()> {
    let mut child = tokio::process::Command::new("sh");
    child
        .arg("-c")
        .arg(command)
        .env("KOSHELF_MANAGED_SYNC", "1");
    for (key, value) in extra {
        child.env(key, value);
    }
    let mut child = child
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .context("Could not start sync command")?;
    let stdout = tokio::spawn(capture(child.stdout.take().unwrap(), live.clone()));
    let stderr = tokio::spawn(capture(child.stderr.take().unwrap(), live));
    let status = child
        .wait()
        .await
        .context("Could not wait for sync command")?;
    stdout.await??;
    stderr.await??;
    anyhow::ensure!(
        status.success(),
        "Sync command failed ({status}). Check the transfer log; existing library data is still available."
    );
    Ok(())
}
