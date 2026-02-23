# ComicLingo

App para aprender ingles con comics: captura palabras/expresiones por texto o imagen, guarda un diccionario personal y practica con ejercicios generados por IA.

## Stack

- Frontend: React 19 + Vite + Tailwind CSS
- Backend: Express + SQLite (`better-sqlite3`)
- IA: Gemini (llamadas desde backend)

## Requisitos

- Node.js 20+
- Una API key de Gemini

## Configuracion

1. Copia variables de entorno:

```bash
cp .env.example .env
```

2. Rellena `GEMINI_API_KEY` en `.env`.
3. (Opcional) Define modelos fallback de Gemini:

```bash
GEMINI_MODEL_LIST=gemini-2.5-flash,gemini-3-flash-preview
```

4. Instala dependencias:

```bash
npm install
```

5. Ejecuta en desarrollo:

```bash
npm run dev
```

La app quedara en `http://localhost:3002` (o el valor de `PORT` si lo defines).

## Scripts

- `npm run dev`: servidor Express + Vite middleware
- `npm run build`: build del frontend
- `npm run preview`: preview de Vite
- `npm run typecheck`: chequeo de TypeScript

## Seguridad aplicada

- La API key ya no se expone al cliente.
- Las llamadas a Gemini se hacen desde endpoints backend (`/api/ai/*`).
- `.env` queda excluido de git mediante `.gitignore`.
- Validacion basica en endpoints para evitar payloads malformados.
