-- Cached Goodreads community ratings. A row with a null rating is a remembered miss.
CREATE TABLE goodreads_ratings (
    item_id TEXT PRIMARY KEY,
    book_id TEXT,
    rating REAL,
    rating_count INTEGER,
    url TEXT,
    fetched_at TEXT NOT NULL
);
