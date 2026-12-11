use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SiteCapabilities {
    pub has_books: bool,
    pub has_comics: bool,
    pub has_reading_data: bool,
    pub has_collections: bool,
    pub has_files: bool,

    pub has_writeback: bool,
    pub has_archive: bool,
    pub has_library_management: bool,
    /// Serve was started with `--sync`. Omitted when false so older clients ignore it.
    #[serde(default, skip_serializing_if = "is_false")]
    pub sync_on_start: bool,
}

fn is_false(value: &bool) -> bool {
    !*value
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PasswordPolicy {
    pub min_chars: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SiteAuth {
    pub authenticated: bool,
    #[serde(default)]
    pub method: Option<String>,
    pub password_policy: PasswordPolicy,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SiteData {
    pub title: String,
    pub language: String,
    pub capabilities: SiteCapabilities,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auth: Option<SiteAuth>,
}

impl Default for SiteData {
    fn default() -> Self {
        Self {
            title: String::new(),
            language: "en_US".to_string(),
            capabilities: SiteCapabilities::default(),
            auth: None,
        }
    }
}
