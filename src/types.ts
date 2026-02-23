export interface Example {
  english: string;
  spanish: string;
}

export interface Word {
  id?: number;
  english: string;
  spanish: string;
  type: string; // noun, verb, expression, etc.
  examples: Example[];
  verbForms?: {
    present: string;
    pastSimple: string;
    pastParticiple: string;
  };
  created_at?: string;
}

export interface Exercise {
  sentence: string; // Sentence with a blank like "I ____ to the store."
  answer: string;
  options: string[];
  translation: string;
}
