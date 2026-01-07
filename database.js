const Database = require('better-sqlite3');
const db = new Database('aggregator.db');

db.prepare(`
    CREATE TABLE IF NOT EXISTS videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        url TEXT UNIQUE,
        thumbnail TEXT
    )
`).run();

module.exports = {
    saveVideo: (title, url, thumb) => {
        try {
            const insert = db.prepare('INSERT OR IGNORE INTO videos (title, url, thumbnail) VALUES (?, ?, ?)');
            insert.run(title, url, thumb);
        } catch (err) { console.error("Save Error:", err.message); }
    },
    getVideos: () => {
        try {
            return db.prepare('SELECT * FROM videos ORDER BY id DESC').all();
        } catch (err) { 
            console.error("Fetch Error:", err.message);
            return []; 
        }
    }
};