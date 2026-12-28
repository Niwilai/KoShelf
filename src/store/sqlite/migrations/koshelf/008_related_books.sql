-- Cached Audible related-book lookups. The key is the set of seed books.
CREATE TABLE related_book_cache (
    cache_key TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    fetched_at TEXT NOT NULL
);
