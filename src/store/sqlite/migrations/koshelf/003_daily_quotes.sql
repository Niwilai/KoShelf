-- Persist only the highlight identity; display text always comes from the current library.
CREATE TABLE daily_quotes (
    day TEXT PRIMARY KEY,
    annotation_key TEXT NOT NULL
);
