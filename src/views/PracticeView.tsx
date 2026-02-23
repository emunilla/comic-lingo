import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, CheckCircle2, ChevronRight, Loader2, X } from "lucide-react";
import { Exercise, Word } from "../types";
import { geminiService } from "../services/gemini";

type PracticeViewProps = {
  words: Word[];
  onBack: () => void;
};

export function PracticeView({ words, onBack }: PracticeViewProps) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startPractice = async () => {
    if (words.length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const generatedExercises = await geminiService.generateExercises(words);
      setExercises(generatedExercises);
      setCurrentIndex(0);
      setScore(0);
      setFinished(false);
      setSelectedOption(null);
      setIsCorrect(null);
      if (generatedExercises.length === 0) {
        setError("La IA no devolvio ejercicios validos. Reintenta.");
      }
    } catch (err) {
      console.error(err);
      setError("No se pudieron generar ejercicios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startPractice();
  }, []);

  const handleAnswer = (option: string) => {
    if (selectedOption || !exercises[currentIndex]) return;
    setSelectedOption(option);
    const correct = option === exercises[currentIndex].answer;
    setIsCorrect(correct);
    if (correct) setScore((prev) => prev + 1);
  };

  const nextQuestion = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsCorrect(null);
    } else {
      setFinished(true);
    }
  };

  if (words.length < 3) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-full text-center p-8 space-y-6">
        <div className="bg-white p-6 comic-border -rotate-2">
          <AlertCircle size={64} className="text-comic-red mx-auto mb-4" />
          <p className="font-comic text-2xl">¡NECESITAS MAS CONTENIDO!</p>
          <p className="text-slate-600 mt-2">Guarda al menos 3 palabras o expresiones para generar ejercicios.</p>
        </div>
        <button onClick={onBack} className="comic-button bg-comic-yellow">
          VOLVER AL DICCIONARIO
        </button>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 size={48} className="animate-spin text-comic-blue" />
        <p className="font-comic text-xl animate-pulse">GENERANDO RETOS...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="bg-red-100 text-red-700 border-2 border-red-700 p-3 text-sm font-semibold">{error}</div>
        <button onClick={startPractice} className="comic-button w-full bg-comic-yellow">
          REINTENTAR
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center space-y-8 py-10">
        <div className="bg-white comic-border p-8 relative">
          <div className="absolute -top-6 -right-6 bg-comic-red text-white comic-border p-2 rotate-12 font-comic text-2xl">¡WOW!</div>
          <h2 className="font-comic text-5xl mb-4">¡ENTRENAMIENTO COMPLETADO!</h2>
          <div className="text-6xl font-comic text-comic-blue mb-4">
            {score} / {exercises.length}
          </div>
          <p className="text-slate-600">Has asentado nuevos conocimientos hoy.</p>
        </div>
        <div className="flex gap-4">
          <button onClick={onBack} className="comic-button bg-slate-200 flex-1">
            SALIR
          </button>
          <button onClick={startPractice} className="comic-button bg-comic-yellow flex-1">
            REPETIR
          </button>
        </div>
      </motion.div>
    );
  }

  const currentExercise = exercises[currentIndex];
  if (!currentExercise) return null;

  return (
    <motion.div key={currentIndex} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <span className="font-comic text-xl text-slate-400">
          RETO {currentIndex + 1} DE {exercises.length}
        </span>
        <span className="font-comic text-xl text-comic-blue">PUNTOS: {score}</span>
      </div>

      <div className="speech-bubble min-h-[120px] flex items-center justify-center text-center">
        <p className="text-2xl font-medium leading-relaxed">
          {currentExercise.sentence.split("____").map((part, index, array) => (
            <React.Fragment key={index}>
              {part}
              {index < array.length - 1 && (
                <span
                  className={`inline-block min-w-[80px] border-b-4 mx-2 ${
                    selectedOption
                      ? isCorrect
                        ? "text-green-600 border-green-600"
                        : "text-red-600 border-red-600"
                      : "border-black"
                  }`}
                >
                  {selectedOption || "____"}
                </span>
              )}
            </React.Fragment>
          ))}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {currentExercise.options.map((option, index) => (
          <button
            key={`${option}-${index}`}
            disabled={Boolean(selectedOption)}
            onClick={() => handleAnswer(option)}
            className={`comic-button text-left flex justify-between items-center ${
              selectedOption === option
                ? isCorrect
                  ? "bg-green-100 border-green-600"
                  : "bg-red-100 border-red-600"
                : selectedOption && option === currentExercise.answer
                  ? "bg-green-50 border-green-600"
                  : "bg-white"
            }`}
          >
            <span className="font-sans font-bold">{option}</span>
            {selectedOption === option &&
              (isCorrect ? (
                <CheckCircle2 size={20} className="text-green-600" />
              ) : (
                <X size={20} className="text-red-600" />
              ))}
          </button>
        ))}
      </div>

      {selectedOption && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="bg-slate-100 p-4 comic-border border-slate-300 italic text-slate-600 text-center">
            "{currentExercise.translation}"
          </div>
          <button onClick={nextQuestion} className="comic-button w-full bg-comic-yellow flex items-center justify-center gap-2">
            {currentIndex < exercises.length - 1 ? "SIGUIENTE" : "FINALIZAR"} <ChevronRight size={20} />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
