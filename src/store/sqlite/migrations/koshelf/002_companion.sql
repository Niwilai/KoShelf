-- Personal state belongs in the durable application DB, not the library cache.
CREATE TABLE highlight_reviews (
    annotation_id TEXT PRIMARY KEY,
    due_day TEXT NOT NULL,
    interval_days INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    reviewed_day TEXT
);
CREATE TABLE highlight_review_events (
    annotation_id TEXT NOT NULL,
    day TEXT NOT NULL,
    PRIMARY KEY (annotation_id, day)
);
CREATE INDEX highlight_review_events_day ON highlight_review_events(day);
CREATE TABLE sync_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    status TEXT NOT NULL,
    added INTEGER NOT NULL DEFAULT 0,
    updated INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    new_highlights INTEGER NOT NULL DEFAULT 0,
    output TEXT NOT NULL DEFAULT '',
    error TEXT
);
