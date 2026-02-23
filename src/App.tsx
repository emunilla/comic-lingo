import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Upload, 
  BookOpen, 
  Gamepad2, 
  Plus, 
  Trash2, 
  ChevronRight, 
  X, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Type as TypeIcon,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Word, Exercise } from './types';
import { geminiService } from './services/gemini';

type View = 'home' | 'capture' | 'dictionary' | 'practice';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWords();
  }, []);

  const fetchWords = async () => {
    try {
      const res = await fetch('/api/words');
      const data = await res.json();
      setWords(data);
    } catch (err) {
      console.error('Error fetching words:', err);
    }
  };

  const saveWord = async (word: Word) => {
    try {
      await fetch('/api/words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(word),
      });
      fetchWords();
    } catch (err) {
      console.error('Error saving word:', err);
    }
  };

  const deleteWord = async (id: number) => {
    try {
      await fetch(`/api/words/${id}`, { method: 'DELETE' });
      fetchWords();
    } catch (err) {
      console.error('Error deleting word:', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-stone-100 shadow-2xl border-x-4 border-black">
      {/* Header */}
      <header className="bg-comic-yellow p-4 comic-border m-4 mb-2 flex justify-between items-center">
        <h1 className="font-comic text-4xl tracking-tighter text-black cursor-pointer" onClick={() => setView('home')}>COMIC LINGO</h1>
        <div className="flex gap-2">
          <button 
            onClick={() => setView('capture')}
            className={`p-2 rounded-full transition-colors ${view === 'capture' ? 'bg-black text-white' : 'hover:bg-black/10'}`}
          >
            <Plus size={24} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <HomeView 
              words={words.slice(0, 10)} 
              onViewAll={() => setView('dictionary')}
              onCapture={() => setView('capture')}
            />
          )}
          {view === 'dictionary' && (
            <DictionaryView 
              words={words} 
              onDelete={deleteWord} 
              onEmpty={() => setView('capture')}
            />
          )}
          {view === 'capture' && (
            <CaptureView 
              onSave={saveWord} 
              onBack={() => setView('home')} 
            />
          )}
          {view === 'practice' && (
            <PracticeView 
              words={words} 
              onBack={() => setView('home')} 
            />
          )}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4 pointer-events-none">
        <div className="bg-white comic-border p-2 flex justify-around items-center pointer-events-auto">
          <NavButton 
            active={view === 'home'} 
            onClick={() => setView('home')} 
            icon={<BookOpen size={24} />} 
            label="Inicio" 
          />
          <NavButton 
            active={view === 'dictionary'} 
            onClick={() => setView('dictionary')} 
            icon={<BookOpen size={24} />} 
            label="Diccionario" 
          />
          <NavButton 
            active={view === 'capture'} 
            onClick={() => setView('capture')} 
            icon={<Plus size={24} />} 
            label="Capturar" 
            primary
          />
          <NavButton 
            active={view === 'practice'} 
            onClick={() => setView('practice')} 
            icon={<Gamepad2 size={24} />} 
            label="Practicar" 
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, primary }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, primary?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 transition-all ${
        primary ? 'bg-comic-yellow comic-border -mt-8 px-4 py-3' : ''
      } ${active && !primary ? 'text-comic-blue scale-110' : 'text-slate-600'}`}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

// --- VIEWS ---

function HomeView({ words, onViewAll, onCapture }: { words: Word[], onViewAll: () => void, onCapture: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="bg-white comic-border p-6 rotate-1">
        <h2 className="font-comic text-3xl mb-2 text-comic-blue">¡BIENVENIDO!</h2>
        <p className="text-slate-600">Sigue aprendiendo con tus cómics. Aquí tienes tus últimas capturas.</p>
      </div>

      <div className="flex justify-between items-end">
        <h3 className="font-comic text-2xl tracking-wide">ÚLTIMAS ADQUISICIONES</h3>
        <button onClick={onViewAll} className="text-comic-blue font-bold text-sm hover:underline">VER TODO</button>
      </div>

      {words.length === 0 ? (
        <div className="bg-white comic-border p-8 text-center space-y-4">
          <p className="font-comic text-xl">AÚN NO HAY NADA AQUÍ...</p>
          <button onClick={onCapture} className="comic-button bg-comic-yellow">EMPEZAR A CAPTURAR</button>
        </div>
      ) : (
        <div className="space-y-3">
          {words.map((word) => (
            <div key={word.id} className="bg-white comic-border p-3 flex justify-between items-center">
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

function DictionaryView({ words, onDelete, onEmpty }: { words: Word[], onDelete: (id: number) => void, onEmpty: () => void }) {
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'alpha'>('date');

  const types = ['all', ...Array.from(new Set(words.map(w => w.type.toLowerCase())))];

  const filteredWords = words
    .filter(w => {
      const matchesSearch = w.english.toLowerCase().includes(search.toLowerCase()) || 
                            w.spanish.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === 'all' || w.type.toLowerCase() === filterType;
      return matchesSearch && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === 'alpha') return a.english.localeCompare(b.english);
      return 0; // Default is by date (already sorted by server)
    });

  if (words.length === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center h-full text-center p-8"
      >
        <div className="bg-white p-6 comic-border mb-6 rotate-2">
          <BookOpen size={64} className="text-comic-blue mx-auto mb-4" />
          <p className="font-comic text-2xl">¡Tu diccionario está vacío!</p>
          <p className="text-slate-600 mt-2">Captura palabras o expresiones de tus cómics favoritos para empezar.</p>
        </div>
        <button onClick={onEmpty} className="comic-button bg-comic-yellow">
          CAPTURAR AHORA
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4"
    >
      <div className="bg-white comic-border p-4 space-y-3">
        <div className="relative">
          <input 
            type="text"
            placeholder="Buscar palabra o expresión..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full p-2 pl-10 comic-border focus:outline-none"
          />
          <Plus className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 rotate-45" size={20} />
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {types.map(t => (
            <button 
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border-2 border-black transition-colors whitespace-nowrap ${
                filterType === t ? 'bg-black text-white' : 'bg-white text-black'
              }`}
            >
              {t === 'all' ? 'TODOS' : t}
            </button>
          ))}
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-400">{filteredWords.length} RESULTADOS</span>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs font-bold bg-transparent focus:outline-none"
          >
            <option value="date">MÁS RECIENTES</option>
            <option value="alpha">ALFABÉTICO</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredWords.map((word) => (
          <div 
            key={word.id} 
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
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white comic-border w-full max-w-sm overflow-hidden"
            >
              <div className="bg-comic-blue p-4 flex justify-between items-center border-b-4 border-black">
                <h3 className="font-comic text-3xl text-white tracking-wider">{selectedWord.english}</h3>
                <button onClick={() => setSelectedWord(null)} className="text-white hover:rotate-90 transition-transform">
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 space-y-6">
                <div>
                  <p className="text-xs font-mono text-slate-400 uppercase mb-1">Traducción</p>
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
                    {selectedWord.examples.map((ex, i) => (
                      <div key={i} className="bg-slate-50 p-3 border-l-4 border-comic-yellow">
                        <p className="font-medium text-slate-800">"{ex.english}"</p>
                        <p className="text-sm text-slate-500 mt-1">{ex.spanish}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex justify-between items-center border-t border-slate-100">
                  <button 
                    onClick={() => {
                      if (confirm('¿Seguro que quieres borrar esta palabra?')) {
                        onDelete(selectedWord.id!);
                        setSelectedWord(null);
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

function CaptureView({ onSave, onBack }: { onSave: (word: Word) => void, onBack: () => void }) {
  const [mode, setMode] = useState<'choice' | 'text' | 'image'>('choice');
  const [inputText, setInputText] = useState('');
  const [results, setResults] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    
    setLoading(true);
    try {
      const result = await geminiService.translateText(inputText);
      setResults([result]);
      setMode('choice'); // Switch back to show results
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setLoading(true);
      try {
        const words = await geminiService.analyzeImage(base64);
        setResults(words);
        setMode('choice');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setCameraActive(true);
    setMode('image');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setCameraActive(false);
      setMode('choice');
    }
  };

  const takePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const base64 = canvas.toDataURL('image/jpeg');
      
      // Stop stream
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setCameraActive(false);
      
      processImage(base64);
    }
  };

  const processImage = async (base64: string) => {
    setLoading(true);
    try {
      const words = await geminiService.analyzeImage(base64);
      setResults(words);
      setMode('choice');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
          <X size={24} />
        </button>
        <h2 className="font-comic text-3xl tracking-wider">NUEVA CAPTURA</h2>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 size={48} className="animate-spin text-comic-blue" />
          <p className="font-comic text-xl animate-pulse">LA IA ESTÁ ANALIZANDO...</p>
        </div>
      ) : mode === 'choice' && results.length === 0 ? (
        <div className="grid grid-cols-1 gap-4">
          <button 
            onClick={() => setMode('text')}
            className="bg-white comic-border p-6 flex flex-col items-center gap-3 hover:bg-comic-yellow transition-colors group"
          >
            <TypeIcon size={40} className="text-comic-blue group-hover:text-black" />
            <span className="font-comic text-2xl text-center">ESCRIBIR TEXTO O EXPRESIÓN</span>
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="bg-white comic-border p-6 flex flex-col items-center gap-3 hover:bg-comic-yellow transition-colors group"
          >
            <ImageIcon size={40} className="text-comic-red group-hover:text-black" />
            <span className="font-comic text-2xl">SUBIR IMAGEN</span>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              accept="image/*" 
              className="hidden" 
            />
          </button>

          <button 
            onClick={startCamera}
            className="bg-white comic-border p-6 flex flex-col items-center gap-3 hover:bg-comic-yellow transition-colors group"
          >
            <Camera size={40} className="text-green-500 group-hover:text-black" />
            <span className="font-comic text-2xl">USAR CÁMARA</span>
          </button>
        </div>
      ) : mode === 'text' ? (
        <form onSubmit={handleTextSubmit} className="space-y-4">
          <div className="speech-bubble mb-8">
            <textarea 
              autoFocus
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Escribe la palabra o expresión que no entiendes..."
              className="w-full h-32 p-2 focus:outline-none text-lg resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode('choice')} className="comic-button bg-slate-200 flex-1">CANCELAR</button>
            <button type="submit" className="comic-button bg-comic-yellow flex-1">TRADUCIR</button>
          </div>
        </form>
      ) : mode === 'image' && cameraActive ? (
        <div className="space-y-4">
          <div className="comic-border bg-black aspect-[3/4] overflow-hidden relative">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute inset-0 border-2 border-white/30 pointer-events-none flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-comic-yellow/50 rounded-lg" />
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => {
                const stream = videoRef.current?.srcObject as MediaStream;
                stream?.getTracks().forEach(t => t.stop());
                setCameraActive(false);
                setMode('choice');
              }} 
              className="comic-button bg-slate-200 flex-1"
            >
              CANCELAR
            </button>
            <button onClick={takePhoto} className="comic-button bg-comic-red text-white flex-1">CAPTURAR</button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="font-comic text-xl text-slate-500">RESULTADOS ENCONTRADOS:</p>
          <div className="space-y-4">
            {results.map((res, idx) => (
              <div key={idx} className="bg-white comic-border p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-comic text-2xl text-comic-blue">{res.english}</h4>
                    <p className="text-comic-red font-bold">{res.spanish}</p>
                  </div>
                  <button 
                    disabled={savedIds.has(res.english)}
                    onClick={() => {
                      onSave(res);
                      setSavedIds(prev => new Set(prev).add(res.english));
                    }}
                    className={`comic-button text-sm py-1 ${savedIds.has(res.english) ? 'bg-green-100 text-green-700 border-green-700' : 'bg-comic-yellow'}`}
                  >
                    {savedIds.has(res.english) ? <CheckCircle2 size={16} /> : 'GUARDAR'}
                  </button>
                </div>
                <div className="text-sm space-y-1">
                  {res.verbForms && (
                    <div className="flex gap-2 text-[10px] font-mono text-slate-400 mb-2">
                      <span>{res.verbForms.present}</span>
                      <span>•</span>
                      <span>{res.verbForms.pastSimple}</span>
                      <span>•</span>
                      <span>{res.verbForms.pastParticiple}</span>
                    </div>
                  )}
                  {res.examples.slice(0, 1).map((ex, i) => (
                    <React.Fragment key={i}>
                      <p className="text-slate-600 italic">"{ex.english}"</p>
                      <p className="text-slate-400 text-xs">({ex.spanish})</p>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => { setResults([]); setMode('choice'); }} className="comic-button w-full bg-slate-100">
            VOLVER A INTENTAR
          </button>
        </div>
      )}
    </motion.div>
  );
}

function PracticeView({ words, onBack }: { words: Word[], onBack: () => void }) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const startPractice = async () => {
    if (words.length < 3) return;
    setLoading(true);
    try {
      const ex = await geminiService.generateExercises(words);
      setExercises(ex);
      setCurrentIndex(0);
      setScore(0);
      setFinished(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startPractice();
  }, []);

  const handleAnswer = (option: string) => {
    if (selectedOption) return;
    setSelectedOption(option);
    const correct = option === exercises[currentIndex].answer;
    setIsCorrect(correct);
    if (correct) setScore(s => s + 1);
  };

  const nextQuestion = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex(c => c + 1);
      setSelectedOption(null);
      setIsCorrect(null);
    } else {
      setFinished(true);
    }
  };

  if (words.length < 3) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center h-full text-center p-8 space-y-6"
      >
        <div className="bg-white p-6 comic-border -rotate-2">
          <AlertCircle size={64} className="text-comic-red mx-auto mb-4" />
          <p className="font-comic text-2xl">¡NECESITAS MÁS CONTENIDO!</p>
          <p className="text-slate-600 mt-2">Guarda al menos 3 palabras o expresiones para poder generar ejercicios de práctica.</p>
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

  if (finished) {
    return (
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-center space-y-8 py-10"
      >
        <div className="bg-white comic-border p-8 relative">
          <div className="absolute -top-6 -right-6 bg-comic-red text-white comic-border p-2 rotate-12 font-comic text-2xl">
            ¡WOW!
          </div>
          <h2 className="font-comic text-5xl mb-4">¡ENTRENAMIENTO COMPLETADO!</h2>
          <div className="text-6xl font-comic text-comic-blue mb-4">
            {score} / {exercises.length}
          </div>
          <p className="text-slate-600">¡Has asentado nuevos conocimientos hoy!</p>
        </div>
        <div className="flex gap-4">
          <button onClick={onBack} className="comic-button bg-slate-200 flex-1">SALIR</button>
          <button onClick={startPractice} className="comic-button bg-comic-yellow flex-1">REPETIR</button>
        </div>
      </motion.div>
    );
  }

  const current = exercises[currentIndex];
  if (!current) return null;

  return (
    <motion.div 
      key={currentIndex}
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-8"
    >
      <div className="flex justify-between items-center">
        <span className="font-comic text-xl text-slate-400">RETO {currentIndex + 1} DE {exercises.length}</span>
        <span className="font-comic text-xl text-comic-blue">PUNTOS: {score}</span>
      </div>

      <div className="speech-bubble min-h-[120px] flex items-center justify-center text-center">
        <p className="text-2xl font-medium leading-relaxed">
          {current.sentence.split('____').map((part, i, arr) => (
            <React.Fragment key={i}>
              {part}
              {i < arr.length - 1 && (
                <span className={`inline-block min-w-[80px] border-b-4 mx-2 ${
                  selectedOption ? (isCorrect ? 'text-green-600 border-green-600' : 'text-red-600 border-red-600') : 'border-black'
                }`}>
                  {selectedOption || '____'}
                </span>
              )}
            </React.Fragment>
          ))}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {current.options.map((option, idx) => (
          <button 
            key={idx}
            disabled={!!selectedOption}
            onClick={() => handleAnswer(option)}
            className={`comic-button text-left flex justify-between items-center ${
              selectedOption === option 
                ? (isCorrect ? 'bg-green-100 border-green-600' : 'bg-red-100 border-red-600')
                : (selectedOption && option === current.answer ? 'bg-green-50 border-green-600' : 'bg-white')
            }`}
          >
            <span className="font-sans font-bold">{option}</span>
            {selectedOption === option && (isCorrect ? <CheckCircle2 size={20} className="text-green-600" /> : <X size={20} className="text-red-600" />)}
          </button>
        ))}
      </div>

      {selectedOption && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="bg-slate-100 p-4 comic-border border-slate-300 italic text-slate-600 text-center">
            "{current.translation}"
          </div>
          <button onClick={nextQuestion} className="comic-button w-full bg-comic-yellow flex items-center justify-center gap-2">
            {currentIndex < exercises.length - 1 ? 'SIGUIENTE' : 'FINALIZAR'} <ChevronRight size={20} />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
