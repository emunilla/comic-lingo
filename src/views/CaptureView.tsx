import React, { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Image as ImageIcon, Loader2, Type as TypeIcon, X } from "lucide-react";
import { motion } from "motion/react";
import { Word } from "../types";
import { geminiService } from "../services/gemini";

type CaptureViewProps = {
  onSave: (word: Word) => void | Promise<void>;
  onBack: () => void;
};

export function CaptureView({ onSave, onBack }: CaptureViewProps) {
  const [mode, setMode] = useState<"choice" | "text" | "image">("choice");
  const [inputText, setInputText] = useState("");
  const [results, setResults] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const stopCameraStream = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const handleTextSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inputText.trim()) return;

    setError(null);
    setLoading(true);
    setSavedIds(new Set());
    try {
      const result = await geminiService.translateText(inputText.trim());
      setResults([result]);
      setMode("choice");
    } catch (err) {
      console.error(err);
      setError("No pude analizar ese texto. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const processImage = async (base64: string) => {
    setError(null);
    setLoading(true);
    setSavedIds(new Set());
    try {
      const words = await geminiService.analyzeImage(base64);
      setResults(words);
      setMode("choice");
    } catch (err) {
      console.error(err);
      setError("No pude analizar la imagen. Intenta con otra.");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      await processImage(base64);
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setError(null);
    setCameraActive(true);
    setMode("image");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setCameraActive(false);
      setMode("choice");
      setError("No pude abrir la camara. Revisa permisos del navegador.");
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const context = canvas.getContext("2d");
    context?.drawImage(videoRef.current, 0, 0);
    const base64 = canvas.toDataURL("image/jpeg");

    stopCameraStream();
    setCameraActive(false);
    processImage(base64);
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
          <X size={24} />
        </button>
        <h2 className="font-comic text-3xl tracking-wider">NUEVA CAPTURA</h2>
      </div>

      {error && (
        <div className="bg-red-100 text-red-700 border-2 border-red-700 p-3 text-sm font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 size={48} className="animate-spin text-comic-blue" />
          <p className="font-comic text-xl animate-pulse">LA IA ESTA ANALIZANDO...</p>
        </div>
      ) : mode === "choice" && results.length === 0 ? (
        <div className="grid grid-cols-1 gap-4">
          <button
            onClick={() => setMode("text")}
            className="bg-white comic-border p-6 flex flex-col items-center gap-3 hover:bg-comic-yellow transition-colors group"
          >
            <TypeIcon size={40} className="text-comic-blue group-hover:text-black" />
            <span className="font-comic text-2xl text-center">ESCRIBIR TEXTO O EXPRESION</span>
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
            <span className="font-comic text-2xl">USAR CAMARA</span>
          </button>
        </div>
      ) : mode === "text" ? (
        <form onSubmit={handleTextSubmit} className="space-y-4">
          <div className="speech-bubble mb-8">
            <textarea
              autoFocus
              value={inputText}
              onChange={(event) => setInputText(event.target.value)}
              placeholder="Escribe la palabra o expresion que no entiendes..."
              className="w-full h-32 p-2 focus:outline-none text-lg resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode("choice")} className="comic-button bg-slate-200 flex-1">
              CANCELAR
            </button>
            <button type="submit" className="comic-button bg-comic-yellow flex-1">
              TRADUCIR
            </button>
          </div>
        </form>
      ) : mode === "image" && cameraActive ? (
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
                stopCameraStream();
                setCameraActive(false);
                setMode("choice");
              }}
              className="comic-button bg-slate-200 flex-1"
            >
              CANCELAR
            </button>
            <button onClick={takePhoto} className="comic-button bg-comic-red text-white flex-1">
              CAPTURAR
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="font-comic text-xl text-slate-500">RESULTADOS ENCONTRADOS:</p>
          {results.length === 0 ? (
            <p className="text-slate-500 text-sm">No se detectaron elementos validos en la respuesta.</p>
          ) : (
            <div className="space-y-4">
              {results.map((result, index) => {
                const key = `${result.english}-${result.spanish}-${index}`;
                return (
                  <div key={key} className="bg-white comic-border p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-comic text-2xl text-comic-blue">{result.english}</h4>
                        <p className="text-comic-red font-bold">{result.spanish}</p>
                      </div>
                      <button
                        disabled={savedIds.has(key)}
                        onClick={async () => {
                          try {
                            await onSave(result);
                            setSavedIds((prev) => new Set(prev).add(key));
                          } catch (err) {
                            console.error(err);
                            setError("No se pudo guardar la palabra.");
                          }
                        }}
                        className={`comic-button text-sm py-1 ${savedIds.has(key) ? "bg-green-100 text-green-700 border-green-700" : "bg-comic-yellow"}`}
                      >
                        {savedIds.has(key) ? <CheckCircle2 size={16} /> : "GUARDAR"}
                      </button>
                    </div>
                    <div className="text-sm space-y-1">
                      {result.verbForms && (
                        <div className="flex gap-2 text-[10px] font-mono text-slate-400 mb-2">
                          <span>{result.verbForms.present}</span>
                          <span>•</span>
                          <span>{result.verbForms.pastSimple}</span>
                          <span>•</span>
                          <span>{result.verbForms.pastParticiple}</span>
                        </div>
                      )}
                      {result.examples.slice(0, 1).map((example, exampleIndex) => (
                        <React.Fragment key={`${example.english}-${exampleIndex}`}>
                          <p className="text-slate-600 italic">"{example.english}"</p>
                          <p className="text-slate-400 text-xs">({example.spanish})</p>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <button
            onClick={() => {
              setResults([]);
              setSavedIds(new Set());
              setMode("choice");
            }}
            className="comic-button w-full bg-slate-100"
          >
            VOLVER A INTENTAR
          </button>
        </div>
      )}
    </motion.div>
  );
}
