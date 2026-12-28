PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS profiles (
 github_id INTEGER PRIMARY KEY,
 nickname TEXT NOT NULL,
 bio TEXT NOT NULL DEFAULT '',
 avatar_url TEXT,
 role TEXT NOT NULL DEFAULT 'participant' CHECK(role IN ('participant','editor','senior_editor','canon_reviewer','admin','founder')),
 public_profile INTEGER NOT NULL DEFAULT 1 CHECK(public_profile IN (0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS drafts (
 id TEXT PRIMARY KEY,
 owner_id INTEGER NOT NULL REFERENCES profiles(github_id),
 path TEXT NOT NULL,
 body TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS audit_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor_id INTEGER REFERENCES profiles(github_id),
 action TEXT NOT NULL,
 target TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
