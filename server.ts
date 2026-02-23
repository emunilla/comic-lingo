import { config as loadDotenv } from "dotenv";
import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import { GoogleGenAI, Type } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

loadDotenv({ override: true });

type Example = {
  english: string;
  spanish: string;
};

type VerbForms = {
  present: string;
  pastSimple: string;
  pastParticiple: string;
};

type Word = {
  id?: number;
  english: string;
  spanish: string;
  type: string;
  examples: Example[];
  verbForms?: VerbForms;
};

type Exercise = {
  sentence: string;
  answer: string;
  options: string[];
  translation: string;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_GEMINI_MODELS = ["gemini-3-flash-preview", "gemini-2.5-flash"];
const configuredModelList = (process.env.GEMINI_MODEL_LIST || "")
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);
const singleConfiguredModel = process.env.GEMINI_MODEL?.trim();
const GEMINI_MODELS = Array.from(
  new Set(
    configuredModelList.length > 0
      ? configuredModelList
      : singleConfiguredModel
        ? [singleConfiguredModel, ...DEFAULT_GEMINI_MODELS]
        : DEFAULT_GEMINI_MODELS
  )
);
const rawGeminiApiKey =
  process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim() || "";
const isPlaceholderKey =
  rawGeminiApiKey.length === 0 ||
  rawGeminiApiKey.includes("REEMPLAZA_CON_TU_API_KEY") ||
  rawGeminiApiKey.includes("tu_clave_aqui");
const ai = !isPlaceholderKey ? new GoogleGenAI({ apiKey: rawGeminiApiKey }) : null;

function maskSecret(value: string): string {
  if (!value) return "(empty)";
  if (value.length <= 10) return "***";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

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

function safeParseJSON<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function parseDataURL(dataURL: string): { mimeType: string; data: string } | null {
  const match = dataURL.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function getGeminiError(error: unknown): { status: number; message: string } {
  const status = typeof (error as { status?: unknown })?.status === "number"
    ? ((error as { status: number }).status)
    : 502;
  const rawMessage = typeof (error as { message?: unknown })?.message === "string"
    ? ((error as { message: string }).message)
    : "Gemini request failed.";
  const normalized = rawMessage.toLowerCase();

  if (status === 403 && normalized.includes("reported as leaked")) {
    return {
      status: 403,
      message:
        "Tu GEMINI_API_KEY fue marcada como filtrada. Genera una nueva clave en Google AI Studio, actualiza .env y reinicia el servidor.",
    };
  }

  if (status === 400 && normalized.includes("api key not valid")) {
    return {
      status: 400,
      message:
        "La GEMINI_API_KEY no es valida. Revisa .env, pega una clave activa de Google AI Studio y reinicia el servidor.",
    };
  }

  return { status: 502, message: "Gemini request failed." };
}

function shouldTryNextModel(error: unknown): boolean {
  const status = typeof (error as { status?: unknown })?.status === "number"
    ? ((error as { status: number }).status)
    : 0;
  const rawMessage = typeof (error as { message?: unknown })?.message === "string"
    ? ((error as { message: string }).message)
    : "";
  const normalized = rawMessage.toLowerCase();

  if (status === 401 || status === 403) return false;
  if (status === 404 || status === 429 || status >= 500) return true;
  if (status === 400) {
    return (
      normalized.includes("model") ||
      normalized.includes("unsupported") ||
      normalized.includes("not found")
    );
  }
  return false;
}

async function generateContentWithFallback(params: { contents: unknown; config: unknown }) {
  if (!ai) throw new Error("Gemini client not initialized.");
  let lastError: unknown = null;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents as never,
        config: params.config as never,
      });
      return { response, model };
    } catch (error) {
      lastError = error;
      if (!shouldTryNextModel(error)) break;
    }
  }

  throw lastError || new Error("Gemini request failed.");
}

function validateExamples(value: unknown): value is Example[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (example) =>
        example &&
        typeof example === "object" &&
        isString((example as Example).english) &&
        isString((example as Example).spanish)
    )
  );
}

function validateVerbForms(value: unknown): value is VerbForms {
  if (!value || typeof value !== "object") return false;
  const forms = value as VerbForms;
  return (
    isString(forms.present) &&
    isString(forms.pastSimple) &&
    isString(forms.pastParticiple)
  );
}

function validateWordPayload(payload: unknown): {
  valid: boolean;
  error?: string;
  data?: Word;
} {
  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Body must be an object." };
  }

  const word = payload as Partial<Word>;
  if (!isString(word.english) || !isString(word.spanish) || !isString(word.type)) {
    return {
      valid: false,
      error: "english, spanish and type are required non-empty strings.",
    };
  }

  if (!validateExamples(word.examples)) {
    return {
      valid: false,
      error: "examples must be a non-empty array of { english, spanish }.",
    };
  }

  if (word.verbForms && !validateVerbForms(word.verbForms)) {
    return {
      valid: false,
      error: "verbForms must include present, pastSimple and pastParticiple.",
    };
  }

  return {
    valid: true,
    data: {
      english: word.english.trim(),
      spanish: word.spanish.trim(),
      type: word.type.trim(),
      examples: word.examples,
      verbForms: word.verbForms,
    },
  };
}

function normalizeWord(raw: unknown): Word | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<Word>;
  if (!isString(candidate.english) || !isString(candidate.spanish) || !isString(candidate.type)) {
    return null;
  }
  if (!validateExamples(candidate.examples)) return null;
  if (candidate.verbForms && !validateVerbForms(candidate.verbForms)) return null;

  return {
    english: candidate.english.trim(),
    spanish: candidate.spanish.trim(),
    type: candidate.type.trim(),
    examples: candidate.examples,
    verbForms: candidate.verbForms,
  };
}

function normalizeExercise(raw: unknown): Exercise | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<Exercise>;
  if (
    !isString(candidate.sentence) ||
    !isString(candidate.answer) ||
    !isString(candidate.translation) ||
    !Array.isArray(candidate.options) ||
    candidate.options.length !== 4 ||
    !candidate.options.every((option) => isString(option))
  ) {
    return null;
  }

  return {
    sentence: candidate.sentence.trim(),
    answer: candidate.answer.trim(),
    translation: candidate.translation.trim(),
    options: candidate.options.map((option) => option.trim()),
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3002);
  const keySource = process.env.GEMINI_API_KEY
    ? "GEMINI_API_KEY"
    : process.env.GOOGLE_API_KEY
      ? "GOOGLE_API_KEY"
      : "none";

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/words", (req, res) => {
    const words = db.prepare("SELECT * FROM words ORDER BY created_at DESC").all();
    res.json(
      words.map((w) => ({
        ...w,
        examples: safeParseJSON(w.examples, []),
        verbForms: safeParseJSON(w.verb_forms, undefined),
      }))
    );
  });

  app.post("/api/words", (req, res) => {
    const validation = validateWordPayload(req.body);
    if (!validation.valid || !validation.data) {
      return res.status(400).json({ error: validation.error });
    }

    const { english, spanish, type, examples, verbForms } = validation.data;
    const info = db.prepare(
      "INSERT INTO words (english, spanish, type, examples, verb_forms) VALUES (?, ?, ?, ?, ?)"
    ).run(
      english,
      spanish,
      type,
      JSON.stringify(examples),
      verbForms ? JSON.stringify(verbForms) : null
    );
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/words/:id", (req, res) => {
    db.prepare("DELETE FROM words WHERE id = ?").run(req.params.id);
    res.status(204).send();
  });

  app.post("/api/ai/translate", async (req, res) => {
    if (!ai) {
      return res
        .status(500)
        .json({ error: "Missing valid GEMINI_API_KEY (or GOOGLE_API_KEY) on server." });
    }
    const { text } = req.body as { text?: string };
    if (!isString(text)) {
      return res.status(400).json({ error: "text is required." });
    }

    try {
      const { response } = await generateContentWithFallback({
        contents: `Analyze the English word, idiom, or expression: "${text}". Provide the Spanish translation, the type (noun, verb, adjective, expression, idiom, etc.), and two example sentences in both English and Spanish. If it is a verb, identify its base form and provide its three main forms: present (base), past simple, and past participle. Return as a JSON object.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              english: { type: Type.STRING },
              spanish: { type: Type.STRING },
              type: { type: Type.STRING },
              examples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    english: { type: Type.STRING },
                    spanish: { type: Type.STRING },
                  },
                },
              },
              verbForms: {
                type: Type.OBJECT,
                properties: {
                  present: { type: Type.STRING },
                  pastSimple: { type: Type.STRING },
                  pastParticiple: { type: Type.STRING },
                },
              },
            },
            required: ["english", "spanish", "type", "examples"],
          },
        },
      });

      const parsed = safeParseJSON(response.text, null);
      const normalized = normalizeWord(parsed);
      if (!normalized) {
        return res.status(502).json({ error: "Invalid model response format." });
      }
      return res.json(normalized);
    } catch (error) {
      console.error("Gemini translate error:", error);
      const geminiError = getGeminiError(error);
      return res.status(geminiError.status).json({ error: geminiError.message });
    }
  });

  app.post("/api/ai/analyze-image", async (req, res) => {
    if (!ai) {
      return res
        .status(500)
        .json({ error: "Missing valid GEMINI_API_KEY (or GOOGLE_API_KEY) on server." });
    }
    const { base64Image } = req.body as { base64Image?: string };
    if (!isString(base64Image)) {
      return res.status(400).json({ error: "base64Image data URL is required." });
    }
    const parsedImage = parseDataURL(base64Image);
    if (!parsedImage) {
      return res.status(400).json({ error: "Invalid base64 image format." });
    }

    try {
      const { response } = await generateContentWithFallback({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  data: parsedImage.data,
                  mimeType: parsedImage.mimeType,
                },
              },
              {
                text: "Identify difficult English words, idioms, or expressions in this comic panel. For each, provide the Spanish translation, the type (noun, verb, adjective, expression, idiom, etc.), and two example sentences in both English and Spanish. If the word is a verb (regardless of its conjugation in the text), identify its base form and provide its three main forms: present (base), past simple, and past participle. Return as a JSON array.",
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                spanish: { type: Type.STRING },
                type: { type: Type.STRING },
                examples: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      english: { type: Type.STRING },
                      spanish: { type: Type.STRING },
                    },
                  },
                },
                verbForms: {
                  type: Type.OBJECT,
                  properties: {
                    present: { type: Type.STRING },
                    pastSimple: { type: Type.STRING },
                    pastParticiple: { type: Type.STRING },
                  },
                },
              },
              required: ["english", "spanish", "type", "examples"],
            },
          },
        },
      });

      const parsed = safeParseJSON<unknown[]>(response.text, []);
      const normalized = parsed
        .map((word) => normalizeWord(word))
        .filter((word): word is Word => Boolean(word));
      return res.json(normalized);
    } catch (error) {
      console.error("Gemini image error:", error);
      const geminiError = getGeminiError(error);
      return res.status(geminiError.status).json({ error: geminiError.message });
    }
  });

  app.post("/api/ai/exercises", async (req, res) => {
    if (!ai) {
      return res
        .status(500)
        .json({ error: "Missing valid GEMINI_API_KEY (or GOOGLE_API_KEY) on server." });
    }
    const { words } = req.body as { words?: Word[] };
    if (!Array.isArray(words) || words.length < 3) {
      return res.status(400).json({ error: "At least 3 words are required." });
    }

    const normalizedWords = words
      .map((word) => normalizeWord(word))
      .filter((word): word is Word => Boolean(word));
    if (normalizedWords.length < 3) {
      return res
        .status(400)
        .json({ error: "Invalid word payload. Each word needs english/spanish/type/examples." });
    }

    const wordsList = normalizedWords.map((word) => word.english).join(", ");
    try {
      const { response } = await generateContentWithFallback({
        contents: `Generate 5 fill-in-the-blank exercises using these English words/expressions: ${wordsList}. For each exercise, provide the sentence with a blank (use "____"), the correct answer, 3 other plausible but incorrect options (distractors), and the Spanish translation of the full sentence. Return as a JSON array.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sentence: { type: Type.STRING },
                answer: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                translation: { type: Type.STRING },
              },
              required: ["sentence", "answer", "options", "translation"],
            },
          },
        },
      });

      const parsed = safeParseJSON<unknown[]>(response.text, []);
      const normalized = parsed
        .map((exercise) => normalizeExercise(exercise))
        .filter((exercise): exercise is Exercise => Boolean(exercise));
      return res.json(normalized);
    } catch (error) {
      console.error("Gemini exercises error:", error);
      const geminiError = getGeminiError(error);
      return res.status(geminiError.status).json({ error: geminiError.message });
    }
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
    console.log(`Gemini key source: ${keySource} (${maskSecret(rawGeminiApiKey)})`);
    console.log(`[Gemini] Models to try:`, GEMINI_MODELS);
  });
}

startServer();
