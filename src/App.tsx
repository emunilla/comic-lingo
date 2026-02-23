import { useState } from "react";
import { BookOpen, Gamepad2, Plus } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { NavButton } from "./components/NavButton";
import { useWords } from "./hooks/useWords";
import { CaptureView } from "./views/CaptureView";
import { DictionaryView } from "./views/DictionaryView";
import { HomeView } from "./views/HomeView";
import { PracticeView } from "./views/PracticeView";

type View = "home" | "capture" | "dictionary" | "practice";

export default function App() {
  const [view, setView] = useState<View>("home");
  const { words, loading, error, saveWord, deleteWord } = useWords();

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-stone-100 shadow-2xl border-x-4 border-black">
      <header className="bg-comic-yellow p-4 comic-border m-4 mb-2 flex justify-between items-center">
        <h1 className="font-comic text-4xl tracking-tighter text-black cursor-pointer" onClick={() => setView("home")}>
          COMIC LINGO
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView("capture")}
            className={`p-2 rounded-full transition-colors ${view === "capture" ? "bg-black text-white" : "hover:bg-black/10"}`}
          >
            <Plus size={24} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        {loading && (
          <div className="mb-4 text-xs font-semibold bg-slate-200 px-3 py-2 border-2 border-slate-900">
            Cargando diccionario...
          </div>
        )}
        {error && (
          <div className="mb-4 text-xs font-semibold bg-red-100 text-red-700 px-3 py-2 border-2 border-red-700">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {view === "home" && (
            <HomeView words={words.slice(0, 10)} onViewAll={() => setView("dictionary")} onCapture={() => setView("capture")} />
          )}
          {view === "dictionary" && (
            <DictionaryView words={words} onDelete={deleteWord} onEmpty={() => setView("capture")} />
          )}
          {view === "capture" && <CaptureView onSave={saveWord} onBack={() => setView("home")} />}
          {view === "practice" && <PracticeView words={words} onBack={() => setView("home")} />}
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4 pointer-events-none">
        <div className="bg-white comic-border p-2 flex justify-around items-center pointer-events-auto">
          <NavButton active={view === "home"} onClick={() => setView("home")} icon={<BookOpen size={24} />} label="Inicio" />
          <NavButton
            active={view === "dictionary"}
            onClick={() => setView("dictionary")}
            icon={<BookOpen size={24} />}
            label="Diccionario"
          />
          <NavButton
            active={view === "capture"}
            onClick={() => setView("capture")}
            icon={<Plus size={24} />}
            label="Capturar"
            primary
          />
          <NavButton active={view === "practice"} onClick={() => setView("practice")} icon={<Gamepad2 size={24} />} label="Practicar" />
        </div>
      </nav>
    </div>
  );
}
