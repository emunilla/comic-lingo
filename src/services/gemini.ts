import { GoogleGenAI, Type } from "@google/genai";
import { Word, Exercise } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const geminiService = {
  async analyzeImage(base64Image: string): Promise<Word[]> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: base64Image.split(",")[1],
                mimeType: "image/jpeg",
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
                description: "Only for verbs. Provide the three main forms.",
              },
            },
            required: ["english", "spanish", "type", "examples"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  },

  async translateText(text: string): Promise<Word> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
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
              description: "Only for verbs. Provide the three main forms.",
            },
          },
          required: ["english", "spanish", "type", "examples"],
        },
      },
    });

    return JSON.parse(response.text || "{}");
  },

  async generateExercises(words: Word[]): Promise<Exercise[]> {
    const wordsList = words.map(w => w.english).join(", ");
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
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

    return JSON.parse(response.text || "[]");
  },
};
