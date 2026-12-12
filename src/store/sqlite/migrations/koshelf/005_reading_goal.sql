-- One reading goal shared by every browser. It carries into later years until edited.
CREATE TABLE reading_goal (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    target INTEGER NOT NULL CHECK (target BETWEEN 1 AND 999)
);
