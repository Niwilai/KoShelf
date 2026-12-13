//! Reading-position exchange with BookOrbit. Highlights are not touched.
//!
//! BookOrbit matches a file by KOReader's partial MD5. The login is the
//! KOReader sync user created in BookOrbit's settings. Credentials are read
//! from `{data-path}/bookorbit.toml`, or from `KOSHELF_BOOKORBIT_URL`,
//! `KOSHELF_BOOKORBIT_USER`, and `KOSHELF_BOOKORBIT_PASSWORD`.

use super::sidecar_send::note_sidecar_edit;
use super::{Companion, internal};
use crate::pipeline::ingest::refresh_capture;
use crate::server::api::error::{ApiResponseError, ApiResult};
use crate::server::api::responses::error::ApiErrorCode;
use crate::source::koreader::LuaWriter;
use crate::source::metadata::{CapturedMetadata, SourceKind};
use crate::store::sqlite::repo::rows::SidecarPositionRow;
use anyhow::{Context, Result, anyhow};
use chrono::Utc;
use mlua::chunk::ChunkMode;
use mlua::{Lua, LuaOptions, StdLib, Table, Value};
use serde::Deserialize;
use sqlx::SqlitePool;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::time::Duration;

const DEVICE: &str = "KoShelf";
const DEVICE_ID: &str = "koshelf";
const RESET_XPOINTER: &str = "/body/DocFragment[1]/body";

pub(crate) struct BookOrbitAccount {
    base_url: String,
    username: String,
    password: String,
}

#[derive(Clone, Debug, PartialEq)]
struct Spot {
    percent: f64,
    progress: String,
}

#[derive(Debug, PartialEq)]
enum Move {
    Push,
    Write,
    Skip,
}

#[derive(Default)]
struct Counts {
    sent: i64,
    written: i64,
    unmatched: i64,
}

/// Load the BookOrbit login. Environment variables replace individual file fields.
pub(crate) fn load_account(data_path: &Path) -> Option<BookOrbitAccount> {
    let file = read_file(&data_path.join("bookorbit.toml"));
    let url = env_or(
        "KOSHELF_BOOKORBIT_URL",
        file.as_ref().map(|f| f.url.as_str()),
    );
    let user = env_or(
        "KOSHELF_BOOKORBIT_USER",
        file.as_ref().map(|f| f.user.as_str()),
    );
    let password = env_or(
        "KOSHELF_BOOKORBIT_PASSWORD",
        file.as_ref().map(|f| f.password.as_str()),
    );
    match (url, user, password) {
        (Some(url), Some(user), Some(password))
            if !url.is_empty() && !user.is_empty() && !password.is_empty() =>
        {
            Some(BookOrbitAccount {
                base_url: server_root(&url),
                username: user,
                password,
            })
        }
        _ => {
            log::info!(
                "BookOrbit progress is off. Add bookorbit.toml to {} or set KOSHELF_BOOKORBIT_URL, KOSHELF_BOOKORBIT_USER, and KOSHELF_BOOKORBIT_PASSWORD.",
                data_path.display()
            );
            None
        }
    }
}

#[derive(Deserialize)]
struct AccountFile {
    url: String,
    user: String,
    password: String,
}

fn read_file(path: &Path) -> Option<AccountFile> {
    let text = std::fs::read_to_string(path).ok()?;
    match toml::from_str(&text) {
        Ok(file) => Some(file),
        Err(error) => {
            log::error!("Could not read {}: {error}", path.display());
            None
        }
    }
}

fn env_or(name: &str, file_value: Option<&str>) -> Option<String> {
    std::env::var(name)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .or_else(|| {
            file_value
                .map(str::trim)
                .filter(|value| !value.is_empty())
                .map(str::to_string)
        })
}

fn server_root(url: &str) -> String {
    let url = url.trim().trim_end_matches('/');
    let url = url.strip_suffix("/api/v1/koreader").unwrap_or(url);
    url.strip_suffix("/api/v1").unwrap_or(url).to_string()
}

fn choose(local: &Spot, remote: Option<&Spot>, memory: Option<&Spot>) -> Move {
    let Some(remote) = remote else {
        return Move::Push;
    };
    if is_reset(remote) && local.percent > 0.01 {
        return Move::Push;
    }
    if same_spot(local, remote) {
        return Move::Skip;
    }
    let Some(memory) = memory else {
        return Move::Push;
    };
    let local_moved = !same_spot(local, memory);
    let remote_moved = !same_spot(remote, memory);
    if !local_moved && remote_moved && remote.progress.starts_with("/body/") {
        return Move::Write;
    }
    if !local_moved && remote_moved {
        return Move::Skip;
    }
    Move::Push
}

fn chosen_ids(item_ids: &[String]) -> Result<HashSet<String>, &'static str> {
    let ids = item_ids
        .iter()
        .map(|id| id.trim().to_string())
        .filter(|id| !id.is_empty())
        .collect::<HashSet<_>>();
    if ids.is_empty() {
        Err("Choose at least one book.")
    } else {
        Ok(ids)
    }
}

fn is_reset(remote: &Spot) -> bool {
    remote.percent <= 0.01 && (remote.progress == RESET_XPOINTER || remote.progress == "1")
}

fn same_spot(left: &Spot, right: &Spot) -> bool {
    (left.percent - right.percent).abs() < 0.000_5 && left.progress == right.progress
}

impl Companion {
    pub async fn start_bookorbit(
        self: &std::sync::Arc<Self>,
        item_ids: Vec<String>,
    ) -> ApiResult<()> {
        if self.bookorbit.is_none() {
            return Err(ApiResponseError::conflict(
                "BookOrbit progress is not configured. Add bookorbit.toml to the KoShelf data folder.",
            ));
        }
        let wanted = chosen_ids(&item_ids).map_err(|message| {
            ApiResponseError::bad_request_with_message(ApiErrorCode::InvalidQuery, message)
        })?;
        let books = self
            .repo
            .list_sidecar_positions()
            .await
            .map_err(internal)?
            .into_iter()
            .filter(|book| wanted.contains(&book.item_id))
            .collect::<Vec<_>>();
        if books.is_empty() {
            return Err(ApiResponseError::bad_request_with_message(
                ApiErrorCode::InvalidQuery,
                "None of the chosen books have a reading position to exchange.",
            ));
        }
        let permit = self
            .gate
            .clone()
            .try_acquire_owned()
            .map_err(|_| ApiResponseError::conflict("A sync is already running."))?;
        let id = sqlx::query(
            "INSERT INTO sync_runs (started_at, status, direction) VALUES (?, 'running', 'bookorbit')",
        )
        .bind(Utc::now().to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| internal(e.into()))?
        .last_insert_rowid();
        *self.live.lock().await = super::sync::LiveSync {
            running: true,
            phase: "bookorbit".into(),
            output: String::new(),
        };
        let this = self.clone();
        tokio::spawn(async move {
            let _permit = permit;
            let outcome = this.exchange_positions(books).await;
            let output = this.live.lock().await.output.clone();
            let (status, counts, error) = match outcome {
                Ok(counts) => ("succeeded", counts, None),
                Err(error) => {
                    log::error!("BookOrbit progress failed: {error:#}");
                    ("failed", Counts::default(), Some(format!("{error:#}")))
                }
            };
            if let Err(e) = sqlx::query(
                "UPDATE sync_runs SET status = ?, finished_at = ?, added = ?, updated = ?, removed = ?, output = ?, error = ? WHERE id = ?",
            )
            .bind(status)
            .bind(Utc::now().to_rfc3339())
            .bind(counts.sent)
            .bind(counts.written)
            .bind(counts.unmatched)
            .bind(output)
            .bind(error)
            .bind(id)
            .execute(&this.pool)
            .await
            {
                log::error!("Could not save BookOrbit progress result: {e}");
            }
            let mut live = this.live.lock().await;
            live.running = false;
            live.phase = "idle".into();
            this.notifier.publish(this.config.time_config.now_rfc3339());
        });
        Ok(())
    }

    async fn exchange_positions(&self, books: Vec<SidecarPositionRow>) -> Result<Counts> {
        let account = self
            .bookorbit
            .as_ref()
            .context("BookOrbit progress is not configured")?;
        let mut counts = Counts::default();
        let mut left_in_place = false;
        for book in books {
            let hash = book.partial_md5.trim().to_ascii_lowercase();
            if hash.len() != 32 || !hash.chars().all(|c| c.is_ascii_hexdigit()) {
                continue;
            }
            let path = PathBuf::from(&book.metadata_path);
            let Some(local) = read_spot(&path) else {
                continue;
            };
            let remote = match fetch_progress(account, &hash).await {
                Ok(remote) => remote,
                Err(error) if error.is_auth() => return Err(error.into()),
                Err(error) => return Err(error.into()),
            };
            let memory = remembered(&self.pool, &hash).await?;
            match choose(&local, remote.as_ref(), memory.as_ref()) {
                Move::Skip => {}
                Move::Push => match push_progress(account, &hash, &local).await {
                    Ok(()) => {
                        remember(&self.pool, &hash, &local).await?;
                        counts.sent += 1;
                    }
                    Err(ProgressError::Unmatched) => counts.unmatched += 1,
                    Err(error) if error.is_auth() => return Err(error.into()),
                    Err(error) => return Err(error.into()),
                },
                Move::Write => {
                    let remote = remote.expect("a write requires a remote position");
                    if !self.config.writeback_enabled {
                        left_in_place = true;
                    } else if self
                        .write_position(&book.item_id, &path, &local, &remote)
                        .await?
                    {
                        remember(&self.pool, &hash, &remote).await?;
                        counts.written += 1;
                    }
                }
            }
            tokio::time::sleep(Duration::from_millis(100)).await;
        }
        if left_in_place {
            self.note("Writeback is off, so newer BookOrbit positions were left in place.")
                .await;
        }
        self.note(&format!(
            "Sent {} to BookOrbit, wrote {} into sidecars, {} had no matching file.",
            counts.sent, counts.written, counts.unmatched
        ))
        .await;
        Ok(counts)
    }

    async fn write_position(
        &self,
        item_id: &str,
        path: &Path,
        expected: &Spot,
        remote: &Spot,
    ) -> Result<bool> {
        if !self.config.writeback_enabled {
            return Ok(false);
        }
        let _guard = self.repo.metadata_guard().await;
        let Some(current) = read_spot(path) else {
            return Ok(false);
        };
        if !same_spot(&current, expected) {
            return Ok(false);
        }
        let captured = CapturedMetadata::capture(path, SourceKind::Adjacent)?;
        let before = captured.bytes.clone();
        LuaWriter::new().write_captured(&captured, |_lua, table| {
            table.set("percent_finished", remote.percent)?;
            table.set("last_xpointer", remote.progress.as_str())?;
            Ok(())
        })?;
        note_sidecar_edit(&self.pool, &self.config.library_paths, &before, path).await?;
        let refreshed = CapturedMetadata::capture(path, SourceKind::Adjacent)?;
        if let Err(error) = refresh_capture(
            &self.repo,
            item_id,
            Some(&refreshed),
            &self.config.time_config,
        )
        .await
        {
            log::warn!(
                "BookOrbit position was saved; library refresh failed for {item_id}: {error:#}"
            );
        }
        self.notifier.publish(self.config.time_config.now_rfc3339());
        Ok(true)
    }

    async fn note(&self, line: &str) {
        let mut live = self.live.lock().await;
        if !live.output.is_empty() && !live.output.ends_with('\n') {
            live.output.push('\n');
        }
        live.output.push_str(line);
        live.output.push('\n');
        if live.output.len() > 16_384 {
            let mut start = live.output.len() - 16_384;
            while !live.output.is_char_boundary(start) {
                start += 1;
            }
            live.output.drain(..start);
        }
    }
}

#[derive(Debug)]
enum ProgressError {
    Unmatched,
    Auth,
    Other(anyhow::Error),
}

impl ProgressError {
    fn is_auth(&self) -> bool {
        matches!(self, Self::Auth)
    }
}

impl From<ProgressError> for anyhow::Error {
    fn from(error: ProgressError) -> Self {
        match error {
            ProgressError::Unmatched => anyhow!("BookOrbit has no matching file"),
            ProgressError::Auth => anyhow!("BookOrbit rejected the KOReader sync login"),
            ProgressError::Other(error) => error,
        }
    }
}

#[derive(Deserialize)]
struct ProgressBody {
    percentage: Option<f64>,
    progress: Option<String>,
}

async fn fetch_progress(
    account: &BookOrbitAccount,
    hash: &str,
) -> Result<Option<Spot>, ProgressError> {
    let url = format!("{}/api/v1/koreader/syncs/progress/{hash}", account.base_url);
    let body = match request(account, "GET", url, None).await {
        Ok(body) => body,
        Err(ProgressError::Unmatched) => return Ok(None),
        Err(error) => return Err(error),
    };
    let parsed: ProgressBody = serde_json::from_str(&body).unwrap_or(ProgressBody {
        percentage: None,
        progress: None,
    });
    let Some(percent) = parsed.percentage else {
        return Ok(None);
    };
    Ok(Some(Spot {
        percent: normalize_percent(percent),
        progress: parsed.progress.unwrap_or_default(),
    }))
}

async fn push_progress(
    account: &BookOrbitAccount,
    hash: &str,
    local: &Spot,
) -> Result<(), ProgressError> {
    let url = format!("{}/api/v1/koreader/syncs/progress", account.base_url);
    let mut payload = serde_json::json!({
        "document": hash,
        "percentage": local.percent.clamp(0.0, 1.0),
        "device": DEVICE,
        "device_id": DEVICE_ID,
    });
    if !local.progress.is_empty() {
        payload["progress"] = serde_json::Value::String(local.progress.clone());
    }
    request(account, "PUT", url, Some(payload.to_string())).await?;
    Ok(())
}

fn normalize_percent(value: f64) -> f64 {
    (if value > 1.0 { value / 100.0 } else { value }).clamp(0.0, 1.0)
}

async fn request(
    account: &BookOrbitAccount,
    method: &'static str,
    url: String,
    body: Option<String>,
) -> Result<String, ProgressError> {
    let username = account.username.clone();
    let key = format!("{:x}", md5::compute(account.password.as_bytes()));
    tokio::task::spawn_blocking(move || call(method, &url, &username, &key, body))
        .await
        .map_err(|error| ProgressError::Other(anyhow!("BookOrbit request task failed: {error}")))?
}

fn call(
    method: &str,
    url: &str,
    username: &str,
    key: &str,
    body: Option<String>,
) -> Result<String, ProgressError> {
    let agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(20)))
        .build()
        .new_agent();
    let response = if method == "PUT" {
        agent
            .put(url)
            .header("x-auth-user", username)
            .header("x-auth-key", key)
            .header("accept", "application/json")
            .header("user-agent", "KoShelf")
            .header("content-type", "application/json")
            .send(body.unwrap_or_default())
    } else {
        agent
            .get(url)
            .header("x-auth-user", username)
            .header("x-auth-key", key)
            .header("accept", "application/json")
            .header("user-agent", "KoShelf")
            .call()
    };
    match response {
        Ok(response) => response.into_body().read_to_string().map_err(|error| {
            ProgressError::Other(anyhow!("BookOrbit response was unreadable: {error}"))
        }),
        Err(ureq::Error::StatusCode(404)) => Err(ProgressError::Unmatched),
        Err(ureq::Error::StatusCode(401 | 403)) => Err(ProgressError::Auth),
        Err(error) => Err(ProgressError::Other(anyhow!(
            "BookOrbit request failed: {error}"
        ))),
    }
}

fn read_spot(path: &Path) -> Option<Spot> {
    let bytes = std::fs::read(path).ok()?;
    let text = std::str::from_utf8(&bytes).ok()?;
    let lua = Lua::new_with(StdLib::TABLE, LuaOptions::default()).ok()?;
    let table: Table = lua.load(text).set_mode(ChunkMode::Text).eval().ok()?;
    let percent = match table.get::<Value>("percent_finished").ok()? {
        Value::Number(value) => value,
        Value::Integer(value) => value as f64,
        _ => return None,
    };
    let progress = match table.get::<Value>("last_xpointer").ok()? {
        Value::String(value) => value.to_str().ok()?.to_string(),
        _ => String::new(),
    };
    Some(Spot { percent, progress })
}

async fn remembered(pool: &SqlitePool, hash: &str) -> Result<Option<Spot>> {
    let row: Option<(f64, String)> =
        sqlx::query_as("SELECT percent, progress FROM bookorbit_positions WHERE partial_md5 = ?")
            .bind(hash)
            .fetch_optional(pool)
            .await?;
    Ok(row.map(|(percent, progress)| Spot { percent, progress }))
}

async fn remember(pool: &SqlitePool, hash: &str, spot: &Spot) -> Result<()> {
    sqlx::query(
        "INSERT INTO bookorbit_positions (partial_md5, percent, progress, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(partial_md5) DO UPDATE SET percent = excluded.percent, progress = excluded.progress, updated_at = excluded.updated_at",
    )
    .bind(hash)
    .bind(spot.percent)
    .bind(&spot.progress)
    .bind(Utc::now().to_rfc3339())
    .execute(pool)
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn spot(percent: f64, progress: &str) -> Spot {
        Spot {
            percent,
            progress: progress.into(),
        }
    }

    #[test]
    fn server_root_accepts_the_sync_url_or_the_host() {
        assert_eq!(
            server_root("http://example.test:18383/api/v1/koreader/"),
            "http://example.test:18383"
        );
        assert_eq!(
            server_root("http://example.test:18383/api/v1"),
            "http://example.test:18383"
        );
    }

    #[test]
    fn first_exchange_sends_the_sidecar_when_the_positions_differ() {
        let local = spot(0.41, "/body/DocFragment[6]/body/p[1]/text().1");
        let remote = spot(0.2, "/body/DocFragment[3]/body");
        assert_eq!(choose(&local, Some(&remote), None), Move::Push);
    }

    #[test]
    fn an_unchanged_sidecar_takes_a_newer_bookorbit_xpointer() {
        let agreed = spot(0.41, "/body/DocFragment[6]/body/p[1]/text().1");
        let remote = spot(0.55, "/body/DocFragment[8]/body");
        assert_eq!(choose(&agreed, Some(&remote), Some(&agreed)), Move::Write);
    }

    #[test]
    fn both_sides_moving_keeps_the_sidecar() {
        let agreed = spot(0.2, "/body/DocFragment[3]/body");
        let local = spot(0.41, "/body/DocFragment[6]/body/p[1]/text().1");
        let remote = spot(0.5, "/body/DocFragment[7]/body");
        assert_eq!(choose(&local, Some(&remote), Some(&agreed)), Move::Push);
    }

    #[test]
    fn a_reset_does_not_replace_a_real_sidecar_position() {
        let local = spot(0.41, "/body/DocFragment[6]/body/p[1]/text().1");
        let reset = spot(0.0, RESET_XPOINTER);
        assert_eq!(choose(&local, Some(&reset), Some(&local)), Move::Push);
    }

    #[test]
    fn a_page_number_from_bookorbit_is_not_written_into_an_epub_sidecar() {
        let local = spot(0.41, "/body/DocFragment[6]/body/p[1]/text().1");
        let remote = spot(0.5, "12");
        assert_eq!(choose(&local, Some(&remote), Some(&local)), Move::Skip);
    }

    #[test]
    fn an_empty_choice_is_rejected() {
        assert!(chosen_ids(&[]).is_err());
        assert!(chosen_ids(&[String::new(), "  ".into()]).is_err());
        let ids = chosen_ids(&[" book ".into(), "book".into()]).unwrap();
        assert_eq!(ids, HashSet::from(["book".into()]));
    }
}
