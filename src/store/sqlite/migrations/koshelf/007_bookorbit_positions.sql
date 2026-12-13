-- Last reading position exchanged with BookOrbit, per file hash.
-- percent and progress are the position both sides agreed on after that exchange.
CREATE TABLE bookorbit_positions (
    partial_md5 TEXT PRIMARY KEY,
    percent REAL NOT NULL,
    progress TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
