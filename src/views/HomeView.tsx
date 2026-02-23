import { motion } from "motion/react";
import { Word } from "../types";

type HomeViewProps = {
  words: Word[];
  onViewAll: () => void;
  onCapture: () => void;
};

export function HomeView({ words, onViewAll, onCapture }: HomeViewProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="bg-white comic-border p-6 rotate-1">
        <h2 className="font-comic text-3xl mb-2 text-comic-blue">¡BIENVENIDO!</h2>
        <p className="text-slate-600">Sigue aprendiendo con tus comics. Aqui tienes tus ultimas capturas.</p>
      </div>

      <div className="flex justify-between items-end">
        <h3 className="font-comic text-2xl tracking-wide">ULTIMAS ADQUISICIONES</h3>
        <button onClick={onViewAll} className="text-comic-blue font-bold text-sm hover:underline">
          VER TODO
        </button>
      </div>

      {words.length === 0 ? (
        <div className="bg-white comic-border p-8 text-center space-y-4">
          <p className="font-comic text-xl">AUN NO HAY NADA AQUI...</p>
          <button onClick={onCapture} className="comic-button bg-comic-yellow">
            EMPEZAR A CAPTURAR
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {words.map((word) => (
            <div key={word.id ?? `${word.english}-${word.spanish}`} className="bg-white comic-border p-3 flex justify-between items-center">
              <div>
                <span className="font-comic text-xl text-comic-red">{word.english}</span>
                <p className="text-sm text-slate-500 italic">{word.spanish}</p>
              </div>
              <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded uppercase">{word.type}</span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
