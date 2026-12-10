const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const config = require('./config');
fs.mkdirSync(path.dirname(config.databaseFile), {recursive:true});
fs.mkdirSync(config.uploadDir, {recursive:true});
const db = new Database(config.databaseFile);
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS videos (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 filename TEXT NOT NULL,
 original_name TEXT NOT NULL,
 topic TEXT,
 title TEXT,
 description TEXT,
 hashtags TEXT,
 platforms TEXT NOT NULL DEFAULT 'youtube',
 scheduled_at TEXT,
 status TEXT NOT NULL DEFAULT 'draft',
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 published_at TEXT,
 result TEXT
);
CREATE TABLE IF NOT EXISTS logs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 level TEXT NOT NULL,
 message TEXT NOT NULL,
 video_id INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);
const log = (level,message,videoId=null) => db.prepare('INSERT INTO logs(level,message,video_id) VALUES(?,?,?)').run(level,String(message).slice(0,1500),videoId);
module.exports = {db,log};
