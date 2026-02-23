import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("comiclingo.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    english TEXT NOT NULL,
    spanish TEXT NOT NULL,
    type TEXT,
    examples TEXT, -- JSON string
    verb_forms TEXT, -- JSON string
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/words", (req, res) => {
    const words = db.prepare("SELECT * FROM words ORDER BY created_at DESC").all();
    res.json(words.map(w => ({
      ...w,
      examples: JSON.parse(w.examples as string),
      verbForms: w.verb_forms ? JSON.parse(w.verb_forms as string) : undefined
    })));
  });

  app.post("/api/words", (req, res) => {
    const { english, spanish, type, examples, verbForms } = req.body;
    const info = db.prepare(
      "INSERT INTO words (english, spanish, type, examples, verb_forms) VALUES (?, ?, ?, ?, ?)"
    ).run(english, spanish, type, JSON.stringify(examples), verbForms ? JSON.stringify(verbForms) : null);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/words/:id", (req, res) => {
    db.prepare("DELETE FROM words WHERE id = ?").run(req.params.id);
    res.status(204).send();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
