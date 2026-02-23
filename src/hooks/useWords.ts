import { useCallback, useEffect, useState } from "react";
import { Word } from "../types";

export function useWords() {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/words");
      if (!response.ok) {
        throw new Error("No se pudo cargar el diccionario.");
      }
      const data = (await response.json()) as Word[];
      setWords(data);
    } catch (err) {
      console.error("Error fetching words:", err);
      setError("No se pudo cargar el diccionario.");
    } finally {
      setLoading(false);
    }
  }, []);

  const saveWord = useCallback(async (word: Word) => {
    setError(null);
    const response = await fetch("/api/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(word),
    });

    if (!response.ok) {
      throw new Error("No se pudo guardar la palabra.");
    }

    await fetchWords();
  }, [fetchWords]);

  const deleteWord = useCallback(async (id: number) => {
    setError(null);
    const response = await fetch(`/api/words/${id}`, { method: "DELETE" });
    if (!response.ok) {
      throw new Error("No se pudo borrar la palabra.");
    }
    await fetchWords();
  }, [fetchWords]);

  useEffect(() => {
    fetchWords();
  }, [fetchWords]);

  return {
    words,
    loading,
    error,
    fetchWords,
    saveWord,
    deleteWord,
  };
}
