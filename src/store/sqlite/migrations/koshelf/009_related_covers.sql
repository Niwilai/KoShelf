-- Audible cover images, served by KoShelf so the dashboard stays same-origin.
CREATE TABLE related_cover_cache (
    asin TEXT PRIMARY KEY,
    source_url TEXT NOT NULL,
    content_type TEXT,
    bytes BLOB,
    fetched_at TEXT
);
