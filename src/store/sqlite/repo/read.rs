//! Read operations for the library repository.

use std::collections::HashMap;

use anyhow::{Context, Result};
use log::warn;

use crate::server::api::responses::library::{
    LibraryAnnotation, LibraryDetailItem, LibraryListItem,
};
use crate::shelf::library::queries::{ItemSort, LibraryListQuery, SortOrder};
use crate::shelf::models::ChapterEntry;
use crate::shelf::models::ContentType;

use crate::store::sqlite::repo::LibraryRepository;
use crate::store::sqlite::repo::rows::FingerprintRow;

impl LibraryRepository {
    /// Books that have a sidecar and a partial MD5, so a position can be matched.
    pub(crate) async fn list_sidecar_positions(
        &self,
    ) -> Result<Vec<super::rows::SidecarPositionRow>> {
        sqlx::query_as(
            "SELECT i.id AS item_id, i.title AS title, i.authors_json AS authors_json,
                    i.partial_md5_checksum AS partial_md5, f.metadata_path AS metadata_path
             FROM library_items i
             JOIN library_item_fingerprints f ON f.item_id = i.id
             WHERE i.is_archived = 0
               AND i.content_type = 'book'
               AND i.progress_percentage IS NOT NULL
               AND i.partial_md5_checksum IS NOT NULL
               AND f.metadata_path IS NOT NULL
             ORDER BY i.title COLLATE NOCASE, i.id",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to list sidecar positions")
    }

    /// Books the Time to Read card can time: marked reading, or not yet started.
    pub async fn time_to_read_sources(&self) -> Result<Vec<super::rows::TimeToReadSource>> {
        sqlx::query_as(
            "SELECT id, title, cover_url, content_type, status, progress_percentage,
                    last_open_at, partial_md5_checksum,
                    COALESCE(pagemap_doc_pages, doc_pages, parser_pages) AS pages,
                    total_reading_time_sec
             FROM library_items
             WHERE is_archived = 0 AND content_type = 'book'
             ORDER BY id",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load time-to-read books")
    }

    /// Books used to seed related titles and to drop suggestions already owned.
    pub async fn related_shelf_books(&self) -> Result<Vec<super::rows::RelatedShelfBook>> {
        sqlx::query_as(
            "SELECT id, title, authors_json, series_json, status, progress_percentage, last_open_at
             FROM library_items
             WHERE is_archived = 0 AND content_type = 'book'
             ORDER BY id",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load books for related titles")
    }

    /// Titles and covers used to stack the books read on each dashboard day.
    pub async fn week_cover_books(&self) -> Result<Vec<super::rows::WeekCoverBook>> {
        sqlx::query_as(
            "SELECT id, title, cover_url, content_type, partial_md5_checksum
             FROM library_items ORDER BY id",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load week cover books")
    }

    pub async fn reading_taste_metadata(&self) -> Result<Vec<super::rows::ReadingTasteMetadata>> {
        sqlx::query_as("SELECT id, partial_md5_checksum, authors_json, subjects_json, language, series_json FROM library_items ORDER BY id")
            .fetch_all(&self.pool)
            .await
            .context("Failed to load reading taste metadata")
    }

    /// Subject tags for the genre chord chart, filtered by content type.
    pub async fn genre_subjects(
        &self,
        scope: crate::server::api::responses::common::ContentTypeFilter,
    ) -> Result<Vec<Vec<String>>> {
        let rows: Vec<(sqlx::types::Json<Vec<String>>,)> = sqlx::query_as(
            "SELECT subjects_json FROM library_items WHERE (?1 IS NULL OR content_type = ?1) ORDER BY id",
        )
        .bind(scope.sql_value())
        .fetch_all(&self.pool)
        .await
        .context("Failed to load genre subjects")?;
        Ok(rows.into_iter().map(|(subjects,)| subjects.0).collect())
    }

    /// List items matching the given query, sorted with a deterministic
    /// `id` tiebreaker.
    pub async fn list_items(&self, query: &LibraryListQuery) -> Result<Vec<LibraryListItem>> {
        let direction = query.order.unwrap_or_else(|| query.sort.default_order());

        let content_type = query.scope.sql_value();

        sqlx::query_as::<_, LibraryListItem>(list_items_sql(query.sort, direction))
            .bind(content_type)
            .fetch_all(&self.pool)
            .await
            .context("Failed to list library items")
    }

    pub async fn get_item(&self, id: &str) -> Result<Option<LibraryDetailItem>> {
        let sql = if self.use_stable_page_metadata {
            "SELECT
                CASE WHEN i.is_archived THEN 'archived' WHEN i.document_state = 'present' THEN 'available' ELSE 'metadata' END AS availability, i.id, i.title, i.authors_json, i.series_json, i.status,
                i.progress_percentage, i.rating, i.cover_url, i.content_type, i.format,
                i.language, i.publisher, i.description, i.review_note,
                COALESCE(i.pagemap_doc_pages, i.doc_pages, i.parser_pages) as pages,
                i.search_base_path, i.subjects_json, i.identifiers_json,
                COALESCE(f.metadata_writable, 0) AS has_metadata,
                f.metadata_revision, f.metadata_source,
                i.partial_md5_checksum, i.reader_presentation
             FROM library_items i
             LEFT JOIN library_item_fingerprints f ON f.item_id = i.id
             WHERE i.id = ?1"
        } else {
            "SELECT
                CASE WHEN i.is_archived THEN 'archived' WHEN i.document_state = 'present' THEN 'available' ELSE 'metadata' END AS availability, i.id, i.title, i.authors_json, i.series_json, i.status,
                i.progress_percentage, i.rating, i.cover_url, i.content_type, i.format,
                i.language, i.publisher, i.description, i.review_note,
                COALESCE(i.doc_pages, i.parser_pages) as pages,
                i.search_base_path, i.subjects_json, i.identifiers_json,
                COALESCE(f.metadata_writable, 0) AS has_metadata,
                f.metadata_revision, f.metadata_source,
                i.partial_md5_checksum, i.reader_presentation
             FROM library_items i
             LEFT JOIN library_item_fingerprints f ON f.item_id = i.id
             WHERE i.id = ?1"
        };

        let mut item = sqlx::query_as::<_, LibraryDetailItem>(sql)
            .bind(id)
            .fetch_optional(&self.pool)
            .await
            .context("Failed to get library item")?;
        if let Some(item) = &mut item {
            let json: Option<String> =
                sqlx::query_scalar("SELECT custom_metadata_json FROM library_items WHERE id = ?")
                    .bind(id)
                    .fetch_one(&self.pool)
                    .await?;
            item.custom_metadata = json.map(|j| serde_json::from_str(&j)).transpose()?;
        }
        Ok(item)
    }

    /// Sidecar path captured for this item, when the library has one.
    pub async fn item_metadata_path(&self, item_id: &str) -> Result<Option<String>> {
        sqlx::query_scalar(
            "SELECT metadata_path FROM library_item_fingerprints
             WHERE item_id = ? AND metadata_path IS NOT NULL",
        )
        .bind(item_id)
        .fetch_optional(&self.pool)
        .await
        .context("Failed to get item metadata path")
    }

    /// Load all annotations across all items, joined with item metadata.
    pub async fn get_all_annotations(
        &self,
    ) -> Result<Vec<crate::server::api::responses::library::AllAnnotationsEntry>> {
        sqlx::query_as::<_, crate::server::api::responses::library::AllAnnotationsEntry>(
            "SELECT
                a.id, a.chapter, a.datetime, a.datetime_updated, a.pageno,
                a.text, a.note, a.pos0, a.pos1, a.color, a.drawer,
                a.item_id, i.title AS item_title,
                i.authors_json AS item_authors,
                i.cover_url AS item_cover_url,
                i.content_type AS item_content_type,
                i.format AS item_format,
                (ROW_NUMBER() OVER (
                    PARTITION BY a.item_id, a.annotation_kind
                    ORDER BY a.lua_index ASC
                ) - 1) AS item_kind_index
             FROM library_annotations a
             JOIN library_items i ON i.id = a.item_id
             ORDER BY a.datetime DESC, a.id ASC",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to get all annotations")
    }

    /// Load annotations for an item, optionally filtered by kind.
    ///
    /// `kind` should be `"highlight"` or `"bookmark"`, or `None` for both.
    pub async fn get_annotations(
        &self,
        item_id: &str,
        kind: Option<&str>,
    ) -> Result<Vec<LibraryAnnotation>> {
        sqlx::query_as::<_, LibraryAnnotation>(
            "SELECT id, chapter, datetime, datetime_updated, pageno, text, note, pos0, pos1, color, drawer
             FROM library_annotations
             WHERE item_id = ?1 AND (?2 IS NULL OR annotation_kind = ?2)
             ORDER BY lua_index ASC",
        )
        .bind(item_id)
        .bind(kind)
        .fetch_all(&self.pool)
        .await
        .context("Failed to get annotations")
    }

    /// Load chapter entries (fractional positions) for an item.
    pub async fn get_item_chapters(&self, item_id: &str) -> Result<Vec<ChapterEntry>> {
        let row: Option<(String,)> =
            sqlx::query_as("SELECT chapters_json FROM library_items WHERE id = ?1")
                .bind(item_id)
                .fetch_optional(&self.pool)
                .await
                .context("Failed to get item chapters")?;
        match row {
            Some((json,)) => match serde_json::from_str(&json) {
                Ok(chapters) => Ok(chapters),
                Err(e) => {
                    warn!("Failed to parse chapters_json for {}: {}", item_id, e);
                    Ok(Vec::new())
                }
            },
            None => Ok(Vec::new()),
        }
    }

    /// Count annotations grouped by KoShelf type for a given item.
    ///
    /// Returns `(notes, highlights, bookmarks)` where:
    /// - `notes`: highlights that contain a note
    /// - `highlights`: all highlights (including those with notes)
    /// - `bookmarks`: bookmark-type annotations
    pub async fn get_annotation_counts(&self, item_id: &str) -> Result<(i64, i64, i64)> {
        let row: (i64, i64, i64) = sqlx::query_as(
            "SELECT
                COUNT(CASE WHEN annotation_kind = 'highlight' AND note IS NOT NULL THEN 1 END),
                COUNT(CASE WHEN annotation_kind = 'highlight' THEN 1 END),
                COUNT(CASE WHEN annotation_kind = 'bookmark' THEN 1 END)
             FROM library_annotations
             WHERE item_id = ?1",
        )
        .bind(item_id)
        .fetch_one(&self.pool)
        .await
        .context("Failed to get annotation counts")?;
        Ok(row)
    }

    /// Load all stored fingerprints (for reconciliation during incremental builds).
    pub async fn load_all_fingerprints(&self) -> Result<Vec<FingerprintRow>> {
        sqlx::query_as::<_, FingerprintRow>(
            "SELECT item_id, book_path, book_size_bytes, book_modified_unix_ms,
                    metadata_path, metadata_size_bytes, metadata_modified_unix_ms, updated_at,
                    (SELECT custom_metadata_json FROM library_items WHERE id = item_id) AS custom_state
             FROM library_item_fingerprints",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load fingerprints")
    }

    /// Whether at least one non-empty collection exists.
    pub async fn collections_exist(&self) -> Result<bool> {
        let exists: bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM collection_items)")
            .fetch_one(&self.pool)
            .await
            .context("Failed to query collection existence")?;
        Ok(exists)
    }

    /// Load all collections with their books as `LibraryListItem`s, preserving
    /// KOReader's manual ordering both for collections and for books within them.
    pub async fn load_collections_with_items(&self) -> Result<Vec<(String, Vec<LibraryListItem>)>> {
        let names: Vec<(String,)> =
            sqlx::query_as("SELECT name FROM collections ORDER BY display_order ASC, name ASC")
                .fetch_all(&self.pool)
                .await
                .context("Failed to load collections")?;

        let mut result = Vec::with_capacity(names.len());
        for (name,) in names {
            let items = sqlx::query_as::<_, LibraryListItem>(
                "SELECT
                    CASE WHEN li.is_archived THEN 'archived' WHEN li.document_state = 'present' THEN 'available' ELSE 'metadata' END AS availability,
                    li.id, li.title, li.authors_json, li.series_json, li.status,
                    li.progress_percentage, li.rating, li.annotation_count, li.highlight_count,
                    CASE WHEN li.progress_percentage > 0 AND li.progress_percentage < 1 AND li.total_reading_time_sec > 0
                        THEN li.total_reading_time_sec * (1.0 - li.progress_percentage) / li.progress_percentage END AS estimated_remaining_seconds,
                    li.cover_url, li.content_type, li.last_open_at
                 FROM collection_items ci
                 JOIN library_items li ON li.id = ci.item_id
                 WHERE ci.collection_name = ?1
                 ORDER BY ci.item_order ASC, li.id ASC",
            )
            .bind(&name)
            .fetch_all(&self.pool)
            .await
            .context("Failed to load collection items")?;

            result.push((name, items));
        }

        Ok(result)
    }

    /// Query whether the library contains books and/or comics.
    pub async fn query_content_type_flags(&self) -> Result<(bool, bool)> {
        let row: (i32, i32) = sqlx::query_as(
            "SELECT
                COALESCE(MAX(content_type = 'book'), 0),
                COALESCE(MAX(content_type = 'comic'), 0)
             FROM library_items",
        )
        .fetch_one(&self.pool)
        .await
        .context("Failed to query content type flags")?;

        Ok((row.0 != 0, row.1 != 0))
    }

    /// Find the fingerprint row for a given book file path.
    pub async fn find_fingerprint_by_book_path(
        &self,
        book_path: &str,
    ) -> Result<Option<FingerprintRow>> {
        sqlx::query_as::<_, FingerprintRow>(
            "SELECT item_id, book_path, book_size_bytes, book_modified_unix_ms,
                    metadata_path, metadata_size_bytes, metadata_modified_unix_ms, updated_at,
                    (SELECT custom_metadata_json FROM library_items WHERE id = item_id) AS custom_state
             FROM library_item_fingerprints
             WHERE book_path = ?1",
        )
        .bind(book_path)
        .fetch_optional(&self.pool)
        .await
        .context("Failed to find fingerprint by book path")
    }

    /// Load all item IDs (canonical MD5s, used as library_md5s for stats filtering).
    pub async fn load_all_item_ids(&self) -> Result<Vec<String>> {
        let rows: Vec<(String,)> = sqlx::query_as("SELECT id FROM library_items")
            .fetch_all(&self.pool)
            .await
            .context("Failed to load all item IDs")?;
        Ok(rows.into_iter().map(|r| r.0).collect())
    }

    /// Load IDs (MD5) of library items the reader explicitly marked finished
    /// in KOReader (sidecar `summary.status == "complete"`).
    pub async fn load_completed_item_ids(&self) -> Result<Vec<String>> {
        let rows: Vec<(String,)> =
            sqlx::query_as("SELECT id FROM library_items WHERE status = 'complete'")
                .fetch_all(&self.pool)
                .await
                .context("Failed to load completed item IDs")?;
        Ok(rows.into_iter().map(|r| r.0).collect())
    }

    /// Load page scaling inputs keyed by item ID (MD5).
    ///
    /// Returns `(pagemap_doc_pages, doc_pages)` pairs. `doc_pages` is the rendered
    /// page count used as fallback denominator when `stat_book.pages` is unavailable.
    pub async fn load_scaling_inputs(&self) -> Result<HashMap<String, (i32, Option<i32>)>> {
        let rows: Vec<(String, i32, Option<i32>)> = sqlx::query_as(
            "SELECT id, pagemap_doc_pages, doc_pages
             FROM library_items
             WHERE pagemap_doc_pages IS NOT NULL AND has_synthetic_pagination = 1",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load page scaling inputs")?;
        Ok(rows
            .into_iter()
            .map(|(id, pagemap, doc)| (id, (pagemap, doc)))
            .collect())
    }

    /// Load stats-relevant fields for a single item.
    ///
    /// Returns `(hidden_flow_pages, pagemap_doc_pages, has_synthetic_pagination)`,
    /// or `None` if the item doesn't exist.  Used by ingest to detect whether
    /// a re-parsed sidecar changed any field that feeds into statistics.
    pub async fn load_stats_influencing_fields(
        &self,
        item_id: &str,
    ) -> Result<Option<(Option<i32>, Option<i32>, bool)>> {
        let row: Option<(Option<i32>, Option<i32>, bool)> = sqlx::query_as(
            "SELECT hidden_flow_pages, pagemap_doc_pages, has_synthetic_pagination
             FROM library_items WHERE id = ?1",
        )
        .bind(item_id)
        .fetch_optional(&self.pool)
        .await
        .context("Failed to load stats fields")?;
        Ok(row)
    }

    /// Load hidden flow page counts keyed by item ID (MD5).
    ///
    /// Only returns entries where `hidden_flow_pages` is set (i.e., the user has
    /// enabled handmade flows in KOReader with hidden sections).
    pub async fn load_hidden_flow_pages(&self) -> Result<HashMap<String, i32>> {
        let rows: Vec<(String, i32)> = sqlx::query_as(
            "SELECT id, hidden_flow_pages
             FROM library_items
             WHERE hidden_flow_pages IS NOT NULL",
        )
        .fetch_all(&self.pool)
        .await
        .context("Failed to load hidden flow pages")?;
        Ok(rows.into_iter().collect())
    }

    /// Load all share image fingerprints keyed by year.
    pub async fn load_share_image_fingerprints(&self) -> Result<HashMap<i32, String>> {
        let rows: Vec<(i32, String)> =
            sqlx::query_as("SELECT year, fingerprint FROM share_image_fingerprints")
                .fetch_all(&self.pool)
                .await
                .context("Failed to load share image fingerprints")?;
        Ok(rows.into_iter().collect())
    }

    /// Match collections against every visible entry, including missing documents.
    pub async fn load_collection_item_paths(&self) -> Result<Vec<(String, String)>> {
        sqlx::query_as("SELECT id, file_path FROM library_items ORDER BY id ASC")
            .fetch_all(&self.pool)
            .await
            .context("Failed to load collection item paths")
    }

    /// Load `(id, file_path, format)` for every library item.
    ///
    /// Used by the static export pipeline to copy item files into the output.
    pub async fn load_all_item_file_info(&self) -> Result<Vec<(String, String, String)>> {
        let rows: Vec<(String, String, String)> =
            sqlx::query_as(
                "SELECT id, file_path, format FROM library_items WHERE is_archived = 0 AND document_state = 'present'",
            )
                .fetch_all(&self.pool)
                .await
                .context("Failed to load item file info")?;
        Ok(rows)
    }

    /// Find the lua_index and note-on-highlight state for an annotation.
    ///
    /// Returns `(lua_index, had_note)` where `had_note` is:
    /// - `Some(true)` — highlight with an existing note
    /// - `Some(false)` — highlight without a note
    /// - `None` — bookmark (no drawer, not tracked in stats)
    ///
    /// Used by both update and delete write handlers:
    /// - Update uses `had_note` to detect highlight↔note type transitions
    ///   (for setting `datetime_updated` to match KOReader).
    /// - Delete uses `had_note.is_some()` to determine whether the annotation
    ///   is a highlight (decrement `highlight_count`) or bookmark.
    pub async fn find_annotation_write_info(
        &self,
        item_id: &str,
        annotation_id: &str,
    ) -> Result<Option<(i32, Option<bool>)>> {
        let row: Option<(i32, Option<bool>)> = sqlx::query_as(
            "SELECT lua_index, (CASE WHEN drawer IS NOT NULL THEN note IS NOT NULL END)
             FROM library_annotations WHERE id = ?1 AND item_id = ?2",
        )
        .bind(annotation_id)
        .bind(item_id)
        .fetch_optional(&self.pool)
        .await
        .context("Failed to find annotation write info")?;
        Ok(row)
    }

    /// Find the file_path for an item by its canonical ID.
    ///
    /// Used by ingest for duplicate detection (same MD5, different path).
    pub async fn find_book_path_by_id(&self, item_id: &str) -> Result<Option<String>> {
        let row: Option<(String,)> =
            sqlx::query_as("SELECT file_path FROM library_items WHERE id = ?1")
                .bind(item_id)
                .fetch_optional(&self.pool)
                .await
                .context("Failed to find book path by id")?;

        Ok(row.map(|r| r.0))
    }

    /// Load a mapping of item ID → content type for all items.
    ///
    /// Used by statistics loading to tag stats entries by content type
    /// without needing in-memory items.
    pub async fn load_content_types_by_id(&self) -> Result<HashMap<String, ContentType>> {
        let rows: Vec<(String, String)> =
            sqlx::query_as("SELECT id, content_type FROM library_items")
                .fetch_all(&self.pool)
                .await
                .context("Failed to load content types")?;

        Ok(rows
            .into_iter()
            .filter_map(|(id, ct)| {
                let content_type = match ct.as_str() {
                    "book" => ContentType::Book,
                    "comic" => ContentType::Comic,
                    _ => return None,
                };
                Some((id, content_type))
            })
            .collect())
    }
}

#[cfg(test)]
impl LibraryRepository {
    pub async fn item_exists(&self, id: &str) -> Result<bool> {
        let row = sqlx::query("SELECT 1 FROM library_items WHERE id = ?1")
            .bind(id)
            .fetch_optional(&self.pool)
            .await
            .context("Failed to check item existence")?;
        Ok(row.is_some())
    }

    pub async fn count_items(&self) -> Result<i64> {
        let row: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM library_items")
            .fetch_one(&self.pool)
            .await
            .context("Failed to count items")?;
        Ok(row.0)
    }
}

macro_rules! list_items_query {
    ($order_by:literal) => {
        concat!(
            "SELECT
                CASE WHEN is_archived THEN 'archived' WHEN document_state = 'present' THEN 'available' ELSE 'metadata' END AS availability,
                id, title, authors_json, series_json, status,
                progress_percentage, rating, annotation_count, highlight_count,
                CASE WHEN progress_percentage > 0 AND progress_percentage < 1 AND total_reading_time_sec > 0
                    THEN total_reading_time_sec * (1.0 - progress_percentage) / progress_percentage END AS estimated_remaining_seconds,
                cover_url, content_type, last_open_at
             FROM library_items
             WHERE (?1 IS NULL OR content_type = ?1)
             ORDER BY ",
            $order_by,
            " NULLS LAST, id ASC"
        )
    };
}

fn list_items_sql(sort: ItemSort, direction: SortOrder) -> &'static str {
    match (sort, direction) {
        (ItemSort::Title, SortOrder::Asc) => list_items_query!("LOWER(title) ASC"),
        (ItemSort::Title, SortOrder::Desc) => list_items_query!("LOWER(title) DESC"),
        (ItemSort::Author, SortOrder::Asc) => {
            list_items_query!("LOWER(JSON_EXTRACT(authors_json, '$[0]')) ASC")
        }
        (ItemSort::Author, SortOrder::Desc) => {
            list_items_query!("LOWER(JSON_EXTRACT(authors_json, '$[0]')) DESC")
        }
        (ItemSort::Status, SortOrder::Asc) => list_items_query!("status ASC"),
        (ItemSort::Status, SortOrder::Desc) => list_items_query!("status DESC"),
        (ItemSort::Progress, SortOrder::Asc) => list_items_query!("progress_percentage ASC"),
        (ItemSort::Progress, SortOrder::Desc) => list_items_query!("progress_percentage DESC"),
        (ItemSort::Rating, SortOrder::Asc) => list_items_query!("rating ASC"),
        (ItemSort::Rating, SortOrder::Desc) => list_items_query!("rating DESC"),
        (ItemSort::Annotations, SortOrder::Asc) => list_items_query!("annotation_count ASC"),
        (ItemSort::Annotations, SortOrder::Desc) => list_items_query!("annotation_count DESC"),
        (ItemSort::LastOpenAt, SortOrder::Asc) => list_items_query!("last_open_at ASC"),
        (ItemSort::LastOpenAt, SortOrder::Desc) => list_items_query!("last_open_at DESC"),
    }
}

#[cfg(test)]
mod tests {
    use crate::server::api::responses::common::ContentTypeFilter;
    use crate::shelf::library::queries::{ItemSort, LibraryListQuery, SortOrder};
    use crate::store::sqlite::repo::tests::{sample_annotation, sample_item, test_repo};

    #[tokio::test]
    async fn collections_include_current_item_availability() {
        use crate::store::sqlite::repo::rows::{CollectionItemRow, CollectionRow};

        let repo = test_repo().await;
        let states = [
            ("available", false, "present"),
            ("metadata", false, "missing"),
            ("archived", true, "missing"),
        ];
        let mut members = Vec::new();
        for (index, (id, archived, document_state)) in states.iter().enumerate() {
            repo.upsert_item(&sample_item(id)).await.unwrap();
            sqlx::query(
                "UPDATE library_items SET is_archived = ?2, document_state = ?3 WHERE id = ?1",
            )
            .bind(id)
            .bind(archived)
            .bind(document_state)
            .execute(&repo.pool)
            .await
            .unwrap();
            members.push(CollectionItemRow {
                collection_name: "Reading".into(),
                item_id: (*id).into(),
                item_order: index as i64,
            });
        }
        repo.replace_collections(
            &[CollectionRow {
                name: "Reading".into(),
                display_order: 0,
            }],
            &members,
        )
        .await
        .unwrap();
        let paths = repo.load_collection_item_paths().await.unwrap();
        assert_eq!(paths.len(), 3);
        assert_eq!(repo.load_all_item_file_info().await.unwrap().len(), 1);
        let collections = repo.load_collections_with_items().await.unwrap();
        assert_eq!(collections.len(), 1);
        assert_eq!(collections[0].0, "Reading");
        for (item, (expected, _, _)) in collections[0].1.iter().zip(states) {
            assert_eq!(serde_json::to_value(&item.availability).unwrap(), expected);
        }
        assert_eq!(collections[0].1.len(), 3);
    }

    #[tokio::test]
    async fn get_item_returns_none_for_missing_id() {
        let repo = test_repo().await;
        let result = repo.get_item("nonexistent").await.unwrap();
        assert!(result.is_none());
    }

    #[tokio::test]
    async fn list_items_filters_by_content_type() {
        let repo = test_repo().await;

        let mut book = sample_item("book1");
        book.content_type = "book".to_string();
        let mut comic = sample_item("comic1");
        comic.content_type = "comic".to_string();
        comic.format = "cbz".to_string();
        comic.file_path = "/comics/comic1.cbz".to_string();

        repo.upsert_item(&book).await.unwrap();
        repo.upsert_item(&comic).await.unwrap();

        let all = repo.list_items(&LibraryListQuery::default()).await.unwrap();
        assert_eq!(all.len(), 2);

        let books = repo
            .list_items(&LibraryListQuery {
                scope: ContentTypeFilter::Books,
                ..Default::default()
            })
            .await
            .unwrap();
        assert_eq!(books.len(), 1);
        assert_eq!(books[0].id, "book1");

        let comics = repo
            .list_items(&LibraryListQuery {
                scope: ContentTypeFilter::Comics,
                ..Default::default()
            })
            .await
            .unwrap();
        assert_eq!(comics.len(), 1);
        assert_eq!(comics[0].id, "comic1");
    }

    #[tokio::test]
    async fn list_items_sorts_by_title_asc_by_default() {
        let repo = test_repo().await;

        let mut b = sample_item("id-z");
        b.title = "Zebra".to_string();
        b.file_path = "/books/z.epub".to_string();
        repo.upsert_item(&b).await.unwrap();

        let mut a = sample_item("id-a");
        a.title = "Alpha".to_string();
        a.file_path = "/books/a.epub".to_string();
        repo.upsert_item(&a).await.unwrap();

        let items = repo.list_items(&LibraryListQuery::default()).await.unwrap();
        assert_eq!(items[0].title, "Alpha");
        assert_eq!(items[1].title, "Zebra");
    }

    #[tokio::test]
    async fn list_items_sorts_by_rating_desc() {
        let repo = test_repo().await;

        let mut low = sample_item("low");
        low.rating = Some(1);
        low.file_path = "/books/low.epub".to_string();
        repo.upsert_item(&low).await.unwrap();

        let mut high = sample_item("high");
        high.rating = Some(5);
        high.file_path = "/books/high.epub".to_string();
        repo.upsert_item(&high).await.unwrap();

        let items = repo
            .list_items(&LibraryListQuery {
                sort: ItemSort::Rating,
                ..Default::default()
            })
            .await
            .unwrap();
        assert_eq!(items[0].rating, Some(5));
        assert_eq!(items[1].rating, Some(1));
    }

    #[tokio::test]
    async fn list_items_supports_all_sort_and_order_combinations() {
        let repo = test_repo().await;
        repo.upsert_item(&sample_item("sort-arms")).await.unwrap();

        for sort in [
            ItemSort::Title,
            ItemSort::Author,
            ItemSort::Status,
            ItemSort::Progress,
            ItemSort::Rating,
            ItemSort::Annotations,
            ItemSort::LastOpenAt,
        ] {
            for order in [SortOrder::Asc, SortOrder::Desc] {
                let items = repo
                    .list_items(&LibraryListQuery {
                        sort,
                        order: Some(order),
                        ..Default::default()
                    })
                    .await
                    .unwrap();

                assert_eq!(items.len(), 1);
                assert_eq!(items[0].id, "sort-arms");
            }
        }
    }

    #[tokio::test]
    async fn get_annotations_filters_by_kind() {
        let repo = test_repo().await;
        repo.upsert_item(&sample_item("eee")).await.unwrap();
        repo.replace_annotations(
            "eee",
            &[
                sample_annotation("eee", "highlight", 0),
                sample_annotation("eee", "bookmark", 1),
            ],
        )
        .await
        .unwrap();

        let highlights = repo
            .get_annotations("eee", Some("highlight"))
            .await
            .unwrap();
        assert_eq!(highlights.len(), 1);

        let bookmarks = repo.get_annotations("eee", Some("bookmark")).await.unwrap();
        assert_eq!(bookmarks.len(), 1);
    }

    #[tokio::test]
    async fn sync_reading_stats_populates_last_open_at_in_list() {
        let repo = test_repo().await;

        let mut a = sample_item("aaa");
        a.title = "Old Book".to_string();
        a.file_path = "/books/old.epub".to_string();
        repo.upsert_item(&a).await.unwrap();

        let mut b = sample_item("bbb");
        b.title = "New Book".to_string();
        b.file_path = "/books/new.epub".to_string();
        repo.upsert_item(&b).await.unwrap();

        // Before sync: last_open_at should be None
        let items = repo.list_items(&LibraryListQuery::default()).await.unwrap();
        assert!(items.iter().all(|i| i.last_open_at.is_none()));

        // Sync reading stats
        let updates = vec![
            (
                "aaa".to_string(),
                Some("2024-01-01T00:00:00Z".to_string()),
                Some(100),
            ),
            (
                "bbb".to_string(),
                Some("2025-06-01T00:00:00Z".to_string()),
                Some(200),
            ),
        ];
        let changed = repo.sync_reading_stats(&updates).await.unwrap();
        assert_eq!(changed, 2);

        // After sync: last_open_at should be populated
        let items = repo.list_items(&LibraryListQuery::default()).await.unwrap();
        let aaa = items.iter().find(|i| i.id == "aaa").unwrap();
        let bbb = items.iter().find(|i| i.id == "bbb").unwrap();
        assert_eq!(aaa.last_open_at.as_deref(), Some("2024-01-01T00:00:00Z"));
        assert_eq!(bbb.last_open_at.as_deref(), Some("2025-06-01T00:00:00Z"));

        // Re-upsert should NOT overwrite last_open_at (COALESCE preserves it)
        repo.upsert_item(&a).await.unwrap();
        let items = repo.list_items(&LibraryListQuery::default()).await.unwrap();
        let aaa = items.iter().find(|i| i.id == "aaa").unwrap();
        assert_eq!(aaa.last_open_at.as_deref(), Some("2024-01-01T00:00:00Z"));
    }

    #[tokio::test]
    async fn count_and_exists() {
        let repo = test_repo().await;
        assert_eq!(repo.count_items().await.unwrap(), 0);
        assert!(!repo.item_exists("hhh").await.unwrap());

        repo.upsert_item(&sample_item("hhh")).await.unwrap();

        assert_eq!(repo.count_items().await.unwrap(), 1);
        assert!(repo.item_exists("hhh").await.unwrap());
    }
}
