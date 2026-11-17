CREATE TABLE analyses (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX analyses_user_created ON analyses(user_id, created_at DESC);
--> statement-breakpoint
CREATE TABLE community (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  company TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NOT NULL,
  analysis_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewed','dismissed')),
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX community_user_created ON community(user_id, created_at DESC);
