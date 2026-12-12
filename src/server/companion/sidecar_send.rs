//! Sidecars edited in KoShelf that still need to be sent to the Kindle.

use anyhow::Result;
use sqlx::SqlitePool;
use std::path::{Path, PathBuf};

pub fn content_md5(bytes: &[u8]) -> String {
    format!("{:x}", md5::compute(bytes))
}

/// Path of a sidecar relative to its library root, using forward slashes.
pub fn relative_sidecar(library_paths: &[PathBuf], path: &Path) -> Option<String> {
    let path = std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    for root in library_paths {
        let root = std::fs::canonicalize(root).unwrap_or_else(|_| root.clone());
        if let Ok(relative) = path.strip_prefix(&root)
            && !relative.as_os_str().is_empty()
        {
            return Some(relative.to_string_lossy().replace('\\', "/"));
        }
    }
    None
}

/// Remember a sidecar edit. A later edit of the same file keeps the original checksum.
pub async fn note_sidecar_edit(
    pool: &SqlitePool,
    library_paths: &[PathBuf],
    before: &[u8],
    after_path: &Path,
) -> Result<()> {
    let Some(relative_path) = relative_sidecar(library_paths, after_path) else {
        log::warn!(
            "Edited sidecar is outside the library path, so it was not queued for Kindle send: {}",
            after_path.display()
        );
        return Ok(());
    };
    let after = std::fs::read(after_path)?;
    let edited_md5 = content_md5(&after);
    let base_md5 = content_md5(before);
    if base_md5 == edited_md5 {
        return Ok(());
    }
    sqlx::query(
        "INSERT INTO sidecar_sends (relative_path, base_md5, edited_md5) VALUES (?, ?, ?)
         ON CONFLICT(relative_path) DO UPDATE SET edited_md5 = excluded.edited_md5",
    )
    .bind(&relative_path)
    .bind(&base_md5)
    .bind(&edited_md5)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn pending_count(pool: &SqlitePool) -> Result<i64> {
    Ok(sqlx::query_scalar("SELECT COUNT(*) FROM sidecar_sends")
        .fetch_one(pool)
        .await?)
}

impl super::Companion {
    pub async fn note_sidecar_edit(&self, before: &[u8], after_path: &Path) -> Result<()> {
        note_sidecar_edit(&self.pool, &self.config.library_paths, before, after_path).await
    }
}
