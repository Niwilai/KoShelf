-- Sidecars edited in KoShelf and not yet sent to the Kindle.
-- base_md5 is the file before the first unsent edit. edited_md5 is the latest save.
CREATE TABLE sidecar_sends (
    relative_path TEXT PRIMARY KEY,
    base_md5 TEXT NOT NULL,
    edited_md5 TEXT NOT NULL
);

ALTER TABLE sync_runs ADD COLUMN direction TEXT NOT NULL DEFAULT 'pull';
