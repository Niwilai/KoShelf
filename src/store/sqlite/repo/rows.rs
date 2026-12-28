//! Row types written to the library SQLite cache.
//!
//! Read-path queries use contract types directly via `FromRow`.
//! These types are used for the write path only, except `FingerprintRow`
//! which is also read back for incremental build reconciliation.

/// A library book the Time to Read card may offer for a sitting.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct TimeToReadSource {
    pub id: String,
    pub title: String,
    pub cover_url: String,
    pub content_type: String,
    pub status: String,
    pub progress_percentage: Option<f64>,
    pub last_open_at: Option<String>,
    pub partial_md5_checksum: Option<String>,
    pub pages: Option<i64>,
    pub total_reading_time_sec: Option<i64>,
}

/// A library book that can seed or exclude a related-book suggestion.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct RelatedShelfBook {
    pub id: String,
    pub title: String,
    pub authors_json: String,
    pub series_json: Option<String>,
    pub status: String,
    pub progress_percentage: Option<f64>,
    pub last_open_at: Option<String>,
}

/// Cover and title for a book that may appear in the dashboard week.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct WeekCoverBook {
    pub id: String,
    pub title: String,
    pub cover_url: String,
    pub content_type: String,
    pub partial_md5_checksum: Option<String>,
}

/// Metadata used to attribute reading time without loading book details individually.
#[derive(Debug, sqlx::FromRow)]
pub struct ReadingTasteMetadata {
    pub id: String,
    pub partial_md5_checksum: Option<String>,
    pub authors_json: sqlx::types::Json<Vec<String>>,
    pub subjects_json: sqlx::types::Json<Vec<String>>,
    pub language: Option<String>,
    pub series_json:
        Option<sqlx::types::Json<crate::server::api::responses::library::LibrarySeries>>,
}

#[derive(Debug, Clone)]
pub struct LibraryItemRow {
    pub custom_metadata_json: Option<String>,
    pub document_state: crate::shelf::models::DocumentState,
    pub id: String,
    pub file_path: String,
    pub format: String,
    pub content_type: String,
    pub title: String,
    pub authors_json: String,
    pub series_json: Option<String>,
    pub description: Option<String>,
    pub language: Option<String>,
    pub publisher: Option<String>,
    pub subjects_json: String,
    pub identifiers_json: String,
    pub status: String,
    pub progress_percentage: Option<f64>,
    pub rating: Option<i32>,
    pub review_note: Option<String>,
    pub doc_pages: Option<i32>,
    pub pagemap_doc_pages: Option<i32>,
    pub has_synthetic_pagination: bool,
    pub parser_pages: Option<i32>,
    pub cover_url: String,
    pub search_base_path: String,
    pub annotation_count: i32,
    pub bookmark_count: i32,
    pub highlight_count: i32,
    pub partial_md5_checksum: Option<String>,
    pub hidden_flow_pages: Option<i32>,
    pub reader_presentation: Option<String>,
    pub chapters_json: String,
    pub last_open_at: Option<String>,
    pub total_reading_time_sec: Option<i64>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone)]
pub struct AnnotationRow {
    pub id: String,
    pub item_id: String,
    pub annotation_kind: String,
    pub lua_index: i32,
    pub chapter: Option<String>,
    pub datetime: Option<String>,
    pub datetime_updated: Option<String>,
    pub pageno: Option<i32>,
    pub text: Option<String>,
    pub note: Option<String>,
    pub pos0: Option<String>,
    pub pos1: Option<String>,
    pub color: Option<String>,
    pub drawer: Option<String>,
}

#[derive(Debug, Clone)]
pub struct CollectionRow {
    pub name: String,
    pub display_order: i64,
}

#[derive(Debug, Clone)]
pub struct CollectionItemRow {
    pub collection_name: String,
    pub item_id: String,
    pub item_order: i64,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct SidecarPositionRow {
    pub item_id: String,
    pub title: String,
    pub authors_json: sqlx::types::Json<Vec<String>>,
    pub partial_md5: String,
    pub metadata_path: String,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct FingerprintRow {
    #[sqlx(default)]
    pub custom_state: Option<String>,
    pub item_id: String,
    pub book_path: String,
    /// Absent for sidecar-only items.
    pub book_size_bytes: Option<i64>,
    pub book_modified_unix_ms: Option<i64>,
    pub metadata_path: Option<String>,
    pub metadata_size_bytes: Option<i64>,
    pub metadata_modified_unix_ms: Option<i64>,
    pub updated_at: String,
}
