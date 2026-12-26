CREATE TABLE IF NOT EXISTS sitemap_fetches (
  day TEXT NOT NULL,
  file TEXT NOT NULL,
  agent TEXT NOT NULL,
  status INTEGER NOT NULL,
  hits INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(day, file, agent, status)
);
