import sqlite3 from "sqlite3";
import { open } from "sqlite";
import fs from "fs";

(async () => {
  if (!fs.existsSync("./data")) fs.mkdirSync("./data");

  const db = await open({
    filename: "./data/vector.db",
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS embeddings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT,
      vector BLOB,
      file TEXT,
      line_start INTEGER,
      line_end INTEGER
    );
  `);

  console.log("✅ embeddings table created successfully in ./data/vector.db");
})();
