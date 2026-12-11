use anyhow::{Context, Result, ensure};
use std::fs;
use std::path::{Path, PathBuf};

pub const LIBRARY_DB_FILENAME: &str = "library.sqlite";
pub const KOSHELF_DB_FILENAME: &str = "koshelf.sqlite";

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RuntimeDataPathOptions {
    pub data_path: Option<PathBuf>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RuntimeDataLifecycle {
    Ephemeral,
    Persistent,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RuntimeDataPolicySource {
    DataPath,
    AutoEphemeral,
}

impl RuntimeDataPolicySource {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::DataPath => "data_path",
            Self::AutoEphemeral => "auto_ephemeral",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RuntimeDataPolicy {
    pub lifecycle: RuntimeDataLifecycle,
    pub source: RuntimeDataPolicySource,
    /// User-provided persistent data path (only set for persistent policies).
    pub data_path: Option<PathBuf>,
    /// Resolved directory for runtime data files (currently: library DB).
    /// Always set once `set_resolved_data_dir` is called — either the
    /// user-provided persistent path or the ephemeral temp directory.
    resolved_data_dir: Option<PathBuf>,
}

impl RuntimeDataPolicy {
    /// The user-provided persistent data directory, if any.
    pub fn persistent_data_dir(&self) -> Option<&Path> {
        if self.is_persistent() {
            self.data_path.as_deref()
        } else {
            None
        }
    }

    pub fn is_persistent(&self) -> bool {
        matches!(self.lifecycle, RuntimeDataLifecycle::Persistent)
    }

    /// Set the resolved runtime data directory.
    ///
    /// For persistent policies this should equal `data_dir`; for ephemeral
    /// policies it points to the shared temp directory.
    pub fn set_resolved_data_dir(&mut self, path: PathBuf) {
        self.resolved_data_dir = Some(path);
    }

    /// Path to the library SQLite cache inside the resolved data directory.
    pub fn library_db_path(&self) -> Option<PathBuf> {
        self.resolved_data_dir
            .as_deref()
            .map(|dir| dir.join(LIBRARY_DB_FILENAME))
    }

    /// Path to the KoShelf application DB inside the resolved data directory.
    pub fn koshelf_db_path(&self) -> Option<PathBuf> {
        self.resolved_data_dir
            .as_deref()
            .map(|dir| dir.join(KOSHELF_DB_FILENAME))
    }
}

/// Remove the disposable shelf cache while a storage lock is held.
///
/// Deletes `library.sqlite` and its WAL files, plus every saved copy under
/// `<data-path>/library` except `writer.lock`. `koshelf.sqlite` stays.
pub fn clear_library_cache(data_dir: &Path) -> Result<()> {
    let data_dir = std::path::absolute(data_dir)
        .with_context(|| format!("Failed to resolve data path {}", data_dir.display()))?;
    for name in [
        LIBRARY_DB_FILENAME,
        "library.sqlite-wal",
        "library.sqlite-shm",
    ] {
        remove_cache_entry(&data_dir, &data_dir.join(name))?;
    }

    let library = data_dir.join("library");
    match fs::symlink_metadata(&library) {
        Ok(meta) if meta.file_type().is_symlink() => {
            anyhow::bail!(
                "refusing to delete library directory symlink at {}",
                library.display()
            );
        }
        Ok(meta) if !meta.is_dir() => {
            anyhow::bail!(
                "library cache path is not a directory: {}",
                library.display()
            );
        }
        Ok(_) => {}
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(error) => {
            return Err(error).with_context(|| format!("Failed to inspect {}", library.display()));
        }
    }

    for entry in
        fs::read_dir(&library).with_context(|| format!("Failed to read {}", library.display()))?
    {
        let path = entry?.path();
        if path.file_name().and_then(|name| name.to_str()) == Some("writer.lock") {
            continue;
        }
        remove_cache_entry(&data_dir, &path)?;
    }
    Ok(())
}

fn remove_cache_entry(root: &Path, path: &Path) -> Result<()> {
    let meta = match fs::symlink_metadata(path) {
        Ok(meta) => meta,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(error) => {
            return Err(error).with_context(|| format!("Failed to inspect {}", path.display()));
        }
    };
    let parent = path.parent().context("cache path has no parent")?;
    let root = root
        .canonicalize()
        .with_context(|| format!("Failed to resolve {}", root.display()))?;
    let parent = parent
        .canonicalize()
        .with_context(|| format!("Failed to resolve {}", parent.display()))?;
    ensure!(
        parent.starts_with(&root),
        "refusing to delete {} outside {}",
        path.display(),
        root.display()
    );
    if meta.file_type().is_symlink() || meta.is_file() {
        fs::remove_file(path).with_context(|| format!("Failed to delete {}", path.display()))?;
        return Ok(());
    }
    let target = path
        .canonicalize()
        .with_context(|| format!("Failed to resolve {}", path.display()))?;
    ensure!(
        target.starts_with(&root),
        "refusing to delete {} outside {}",
        path.display(),
        root.display()
    );
    fs::remove_dir_all(path).with_context(|| format!("Failed to delete {}", path.display()))?;
    Ok(())
}

pub fn resolve_runtime_data_policy(cli: &RuntimeDataPathOptions) -> RuntimeDataPolicy {
    non_empty_path(cli.data_path.as_ref())
        .map(|data_path| persistent_policy(data_path, RuntimeDataPolicySource::DataPath))
        .unwrap_or_else(ephemeral_policy)
}

fn non_empty_path(path: Option<&PathBuf>) -> Option<PathBuf> {
    path.filter(|candidate| !candidate.as_os_str().is_empty())
        .cloned()
}

fn persistent_policy(path: PathBuf, source: RuntimeDataPolicySource) -> RuntimeDataPolicy {
    RuntimeDataPolicy {
        lifecycle: RuntimeDataLifecycle::Persistent,
        source,
        resolved_data_dir: Some(path.clone()),
        data_path: Some(path),
    }
}

fn ephemeral_policy() -> RuntimeDataPolicy {
    RuntimeDataPolicy {
        lifecycle: RuntimeDataLifecycle::Ephemeral,
        source: RuntimeDataPolicySource::AutoEphemeral,
        data_path: None,
        resolved_data_dir: None,
    }
}

#[cfg(test)]
mod tests {
    use super::{
        KOSHELF_DB_FILENAME, LIBRARY_DB_FILENAME, RuntimeDataLifecycle, RuntimeDataPathOptions,
        RuntimeDataPolicySource, clear_library_cache, resolve_runtime_data_policy,
    };
    use std::path::PathBuf;

    fn options(data_path: Option<&str>) -> RuntimeDataPathOptions {
        RuntimeDataPathOptions {
            data_path: data_path.map(PathBuf::from),
        }
    }

    #[test]
    fn cli_data_path_enables_persistent_policy() {
        let cli = options(Some("/cli/data"));

        let policy = resolve_runtime_data_policy(&cli);

        assert_eq!(policy.lifecycle, RuntimeDataLifecycle::Persistent);
        assert_eq!(policy.source, RuntimeDataPolicySource::DataPath);
        assert_eq!(policy.data_path, Some(PathBuf::from("/cli/data")));
        assert_eq!(
            policy.persistent_data_dir(),
            Some(std::path::Path::new("/cli/data"))
        );
    }

    #[test]
    fn unresolved_paths_fall_back_to_ephemeral_mode() {
        let cli = options(None);

        let policy = resolve_runtime_data_policy(&cli);

        assert_eq!(policy.lifecycle, RuntimeDataLifecycle::Ephemeral);
        assert_eq!(policy.source, RuntimeDataPolicySource::AutoEphemeral);
        assert_eq!(policy.data_path, None);
        assert_eq!(policy.persistent_data_dir(), None);
    }

    #[test]
    fn empty_paths_are_treated_as_unset() {
        let cli = options(Some(""));

        let policy = resolve_runtime_data_policy(&cli);

        assert_eq!(policy.lifecycle, RuntimeDataLifecycle::Ephemeral);
        assert_eq!(policy.source, RuntimeDataPolicySource::AutoEphemeral);
        assert_eq!(policy.data_path, None);
    }

    #[cfg(unix)]
    #[test]
    fn clear_library_cache_removes_the_shelf_cache_and_keeps_app_data() {
        use std::os::unix::fs::symlink;
        let dir = tempfile::tempdir().unwrap();
        let data = dir.path();
        let snapshot = data.join("library/snapshots/book");
        std::fs::create_dir_all(&snapshot).unwrap();
        std::fs::write(snapshot.join("book.json"), b"old").unwrap();
        std::fs::write(data.join("library/writer.lock"), b"lock").unwrap();
        std::fs::write(data.join(LIBRARY_DB_FILENAME), b"old-db").unwrap();
        std::fs::write(data.join("library.sqlite-wal"), b"wal").unwrap();
        std::fs::write(data.join("library.sqlite-shm"), b"shm").unwrap();
        std::fs::write(data.join(KOSHELF_DB_FILENAME), b"keep").unwrap();
        let outside = dir.path().join("outside.txt");
        std::fs::write(&outside, b"safe").unwrap();
        symlink(&outside, data.join("library/escaped")).unwrap();

        clear_library_cache(data).unwrap();

        assert!(!snapshot.exists());
        assert!(!data.join(LIBRARY_DB_FILENAME).exists());
        assert!(!data.join("library.sqlite-wal").exists());
        assert!(!data.join("library.sqlite-shm").exists());
        assert!(!data.join("library/escaped").exists());
        assert_eq!(std::fs::read(&outside).unwrap(), b"safe");
        assert_eq!(
            std::fs::read(data.join("library/writer.lock")).unwrap(),
            b"lock"
        );
        assert_eq!(
            std::fs::read(data.join(KOSHELF_DB_FILENAME)).unwrap(),
            b"keep"
        );
    }

    #[cfg(unix)]
    #[test]
    fn clear_library_cache_refuses_a_symlinked_library_directory() {
        use std::os::unix::fs::symlink;
        let dir = tempfile::tempdir().unwrap();
        let data = dir.path().join("data");
        let elsewhere = dir.path().join("elsewhere");
        std::fs::create_dir_all(elsewhere.join("snapshots")).unwrap();
        std::fs::write(elsewhere.join("snapshots/book.json"), b"keep").unwrap();
        std::fs::create_dir(&data).unwrap();
        symlink(&elsewhere, data.join("library")).unwrap();

        let error = clear_library_cache(&data).unwrap_err();

        assert!(
            error
                .to_string()
                .contains("refusing to delete library directory symlink")
        );
        assert_eq!(
            std::fs::read(elsewhere.join("snapshots/book.json")).unwrap(),
            b"keep"
        );
    }

    #[test]
    fn library_db_path_is_derived_from_resolved_data_dir() {
        let cli = options(Some("/runtime/data"));

        let policy = resolve_runtime_data_policy(&cli);

        assert_eq!(
            policy.library_db_path(),
            Some(PathBuf::from(format!(
                "/runtime/data/{LIBRARY_DB_FILENAME}"
            )))
        );
    }

    #[test]
    fn ephemeral_policy_resolves_library_db_after_setting_data_dir() {
        let cli = options(None);
        let mut policy = resolve_runtime_data_policy(&cli);

        assert!(policy.library_db_path().is_none());

        policy.set_resolved_data_dir(PathBuf::from("/tmp/koshelf-abc"));

        assert_eq!(
            policy.library_db_path(),
            Some(PathBuf::from(format!(
                "/tmp/koshelf-abc/{LIBRARY_DB_FILENAME}"
            )))
        );
        // persistent_data_dir still returns None for ephemeral policies
        assert_eq!(policy.persistent_data_dir(), None);
    }

    #[test]
    fn koshelf_db_path_is_derived_from_resolved_data_dir() {
        let cli = options(Some("/runtime/data"));

        let policy = resolve_runtime_data_policy(&cli);

        assert_eq!(
            policy.koshelf_db_path(),
            Some(PathBuf::from(format!(
                "/runtime/data/{KOSHELF_DB_FILENAME}"
            )))
        );
    }
}
