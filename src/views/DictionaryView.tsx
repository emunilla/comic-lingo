import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { Word } from "../types";

type DictionaryViewProps = {
  words: Word[];
  onDelete: (id: number) => void | Promise<void>;
  onEmpty: () => void;
};

function normalizeType(type: unknown): string {
  if (typeof type !== "string" || type.trim().length === 0) return "unknown";
  return type.toLowerCase();
}

export function DictionaryView({ words, onDelete, onEmpty }: DictionaryViewProps) {
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "alpha">("date");
  const [actionError, setActionError] = useState<string | null>(null);

  const types = useMemo(
    () => ["all", ...Array.from(new Set(words.map((word) => normalizeType(word.type))))],
    [words]
  );

  const filteredWords = useMemo(() => {
    const normalizedSearch = search.toLowerCase();
    return [...words]
      .filter((word) => {
        const matchesSearch =
          word.english.toLowerCase().includes(normalizedSearch) ||
          word.spanish.toLowerCase().includes(normalizedSearch);
        const matchesType = filterType === "all" || normalizeType(word.type) === filterType;
        return matchesSearch && matchesType;
      })
      .sort((a, b) => {
        if (sortBy === "alpha") return a.english.localeCompare(b.english);
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      });
  }, [words, search, filterType, sortBy]);

  if (words.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="bg-white p-6 comic-border mb-6 rotate-2">
          <BookOpen size={64} className="text-comic-blue mx-auto mb-4" />
          <p className="font-comic text-2xl">¡Tu diccionario esta vacio!</p>
          <p className="text-slate-600 mt-2">Captura palabras o expresiones de tus comics favoritos para empezar.</p>
        </div>
        <button onClick={onEmpty} className="comic-button bg-comic-yellow">
          CAPTURAR AHORA
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {actionError && (
        <div className="bg-red-100 text-red-700 border-2 border-red-700 p-3 text-sm font-semibold">
          {actionError}
        </div>
      )}

      <div className="bg-white comic-border p-4 space-y-3">
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar palabra o expresion..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full p-2 pl-10 comic-border focus:outline-none"
          />
          <Plus className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 rotate-45" size={20} />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {types.map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border-2 border-black transition-colors whitespace-nowrap ${
                filterType === type ? "bg-black text-white" : "bg-white text-black"
              }`}
            >
              {type === "all" ? "TODOS" : type}
            </button>
          ))}
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-400">{filteredWords.length} RESULTADOS</span>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as "date" | "alpha")} className="text-xs font-bold bg-transparent focus:outline-none">
            <option value="date">MAS RECIENTES</option>
            <option value="alpha">ALFABETICO</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredWords.map((word) => (
          <div
            key={word.id ?? `${word.english}-${word.spanish}`}
            onClick={() => setSelectedWord(word)}
            className="bg-white comic-border p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50 transition-colors group"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-comic text-2xl text-comic-red">{word.english}</span>
                <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded uppercase">{word.type}</span>
              </div>
              <p className="text-slate-600 italic">{word.spanish}</p>
            </div>
            <ChevronRight className="text-slate-300 group-hover:text-black transition-colors" />
          </div>
        ))}
      </div>

      <AnimatePresence>
        {selectedWord && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white comic-border w-full max-w-sm overflow-hidden">
              <div className="bg-comic-blue p-4 flex justify-between items-center border-b-4 border-black">
                <h3 className="font-comic text-3xl text-white tracking-wider">{selectedWord.english}</h3>
                <button onClick={() => setSelectedWord(null)} className="text-white hover:rotate-90 transition-transform">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <p className="text-xs font-mono text-slate-400 uppercase mb-1">Traduccion</p>
                  <p className="text-2xl font-bold text-comic-red">{selectedWord.spanish}</p>
                </div>

                {selectedWord.verbForms && (
                  <div>
                    <p className="text-xs font-mono text-slate-400 uppercase mb-2">Formas verbales</p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-100 p-2 comic-border">
                        <p className="text-[10px] font-mono text-slate-400 uppercase">Present</p>
                        <p className="font-bold text-sm">{selectedWord.verbForms.present}</p>
                      </div>
                      <div className="bg-slate-100 p-2 comic-border">
                        <p className="text-[10px] font-mono text-slate-400 uppercase">Past Simple</p>
                        <p className="font-bold text-sm">{selectedWord.verbForms.pastSimple}</p>
                      </div>
                      <div className="bg-slate-100 p-2 comic-border">
                        <p className="text-[10px] font-mono text-slate-400 uppercase">Participle</p>
                        <p className="font-bold text-sm">{selectedWord.verbForms.pastParticiple}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-mono text-slate-400 uppercase mb-3">Ejemplos de uso</p>
                  <div className="space-y-4">
                    {selectedWord.examples.map((example, index) => (
                      <div key={`${example.english}-${index}`} className="bg-slate-50 p-3 border-l-4 border-comic-yellow">
                        <p className="font-medium text-slate-800">"{example.english}"</p>
                        <p className="text-sm text-slate-500 mt-1">{example.spanish}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex justify-between items-center border-t border-slate-100">
                  <button
                    onClick={async () => {
                      if (selectedWord.id == null) return;
                      if (!confirm("Seguro que quieres borrar esta palabra?")) return;
                      try {
                        await onDelete(selectedWord.id);
                        setActionError(null);
                        setSelectedWord(null);
                      } catch (error) {
                        console.error(error);
                        setActionError("No se pudo borrar la palabra.");
                      }
                    }}
                    className="text-slate-400 hover:text-red-500 flex items-center gap-1 text-sm transition-colors"
                  >
                    <Trash2 size={16} /> Borrar
                  </button>
                  <button onClick={() => setSelectedWord(null)} className="comic-button bg-comic-yellow text-sm py-1">
                    CERRAR
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
