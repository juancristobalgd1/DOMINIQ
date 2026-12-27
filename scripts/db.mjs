import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const LEVELS = ["greedy", "heuristic", "hybrid", "adaptive"];

function toCount(value, name) {
  if (!Number.isInteger(value) || value < 0) throw new RangeError(`${name} must be a non-negative integer.`);
  return value;
}

export function openStore(file) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saved_game (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      played_at TEXT NOT NULL,
      winner TEXT NOT NULL CHECK (winner IN ('A', 'B')),
      score_a INTEGER NOT NULL,
      score_b INTEGER NOT NULL,
      hands INTEGER NOT NULL,
      level TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS matches_played_at ON matches (played_at DESC);
  `);

  const selectSettings = db.prepare("SELECT key, value FROM settings");
  const upsertSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value");
  const selectGame = db.prepare("SELECT payload, updated_at FROM saved_game WHERE id = 1");
  const upsertGame = db.prepare("INSERT INTO saved_game (id, payload, updated_at) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at");
  const deleteGame = db.prepare("DELETE FROM saved_game WHERE id = 1");
  const insertMatch = db.prepare("INSERT INTO matches (played_at, winner, score_a, score_b, hands, level) VALUES (?, ?, ?, ?, ?, ?)");
  const selectStats = db.prepare(`
    SELECT
      COUNT(*) AS matches,
      COALESCE(SUM(winner = 'A'), 0) AS wins,
      COALESCE(SUM(winner = 'B'), 0) AS losses,
      COALESCE(MAX(score_a), 0) AS bestScore
    FROM matches
  `);

  function readSettings() {
    const settings = { level: null };
    for (const row of selectSettings.all()) {
      if (row.key === "level") settings.level = row.value;
    }
    return settings;
  }

  function writeSettings(patch) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw new TypeError("Settings payload must be an object.");
    if ("level" in patch) {
      if (!LEVELS.includes(patch.level)) throw new RangeError("Unknown AI level.");
      upsertSetting.run("level", patch.level);
    }
    return readSettings();
  }

  function readSavedGame() {
    const row = selectGame.get();
    if (!row) return null;
    return { ...JSON.parse(row.payload), updatedAt: row.updated_at };
  }

  function writeSavedGame(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new TypeError("Game payload must be an object.");
    const updatedAt = new Date().toISOString();
    upsertGame.run(JSON.stringify(payload), updatedAt);
    return { saved: true, updatedAt };
  }

  function clearSavedGame() {
    deleteGame.run();
    return { saved: false };
  }

  function readStats() {
    const row = selectStats.get();
    const matches = Number(row.matches ?? 0);
    const wins = Number(row.wins ?? 0);
    const losses = Number(row.losses ?? 0);
    return {
      matches,
      wins,
      losses,
      bestScore: Number(row.bestScore ?? 0),
      winRate: matches ? wins / matches : 0
    };
  }

  function recordMatch(match) {
    if (!match || typeof match !== "object" || Array.isArray(match)) throw new TypeError("Match payload must be an object.");
    if (match.winner !== "A" && match.winner !== "B") throw new RangeError("Match winner must be A or B.");
    const scoreA = toCount(match.scoreA, "scoreA");
    const scoreB = toCount(match.scoreB, "scoreB");
    const hands = toCount(match.hands, "hands");
    if (hands < 1) throw new RangeError("Match hands must be at least 1.");
    const level = LEVELS.includes(match.level) ? match.level : "hybrid";
    insertMatch.run(new Date().toISOString(), match.winner, scoreA, scoreB, hands, level);
    deleteGame.run();
    return readStats();
  }

  return {
    file,
    readSettings,
    writeSettings,
    readSavedGame,
    writeSavedGame,
    clearSavedGame,
    recordMatch,
    readStats,
    close: () => db.close()
  };
}
