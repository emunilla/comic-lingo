import { Word, Exercise } from "../types";

async function postJSON<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const errorBody = (await response.json().catch(() => null)) as
        | { error?: string; message?: string }
        | null;
      const message = errorBody?.error || errorBody?.message;
      throw new Error(message || `Request failed with ${response.status}`);
    }
    const text = await response.text();
    throw new Error(text || `Request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

export const geminiService = {
  async analyzeImage(base64Image: string): Promise<Word[]> {
    return postJSON<Word[]>("/api/ai/analyze-image", { base64Image });
  },

  async translateText(text: string): Promise<Word> {
    return postJSON<Word>("/api/ai/translate", { text });
  },

  async generateExercises(words: Word[]): Promise<Exercise[]> {
    return postJSON<Exercise[]>("/api/ai/exercises", { words });
  },
};
