# Vidhya Sarthi

Vidhya Sarthi is a small, browser-based AI notes app prototype. It includes searchable notes, folders, favorites, a seven-day activity chart, a writing streak, note sharing, and JSON backups.

## Run it

Install Node.js 18 or later, then start the local app server from this folder:

```sh
node server.js
```

Open `http://localhost:3000` for the notes app. The introductory landing page is available at `http://localhost:3000/welcome`. The app needs the local server for its Gemini assistant; opening an HTML file directly will not provide AI features.

## Deploying to Vercel

Import this folder as the project root. `vercel.json` routes `/` and `/notes` to the notes interface and `/welcome` to the introductory page. The `/api/assist` and `/api/firebase-config` endpoints run as Vercel Functions. Set `API_KEY` in the Vercel project environment variables to enable Gemini actions; add the Firebase web config variables there to enable Google sign-in.

## Saving notes

Notes and folders are stored in this browser's local storage and are not synced to an account. Use the export button in the lower-left profile area to download a JSON backup.

The starter notes are sample content included to make the first launch feel useful. Changes you make are saved locally.

## Doubt-Solving Chatbot API (Phase 1)

The authentication API is a separate Express service in `server/`; it does not replace the existing notes app server. Install dependencies with `npm install`, configure the authentication values in `.env` using `.env.example` as a guide, then run:

```sh
npm run auth:dev
```

The API listens on `http://localhost:4000` by default. Set `MONGODB_URI` to your MongoDB Atlas connection string and replace `JWT_SECRET` and `TEACHER_INVITE_CODE` with private values. Do not commit `.env` or put these secrets in browser code.

Phase 1 endpoints:

- `POST /api/auth/register` — create a student account, or a teacher account with `role: "teacher"` and the configured `inviteCode`.
- `POST /api/auth/login` — authenticate with email and password; returns a JWT and the user's public profile.

Both endpoints use JSON requests and return `{ "success": boolean, "message": string }` responses (successful login also includes `token` and `user`). The API also provides `verifyToken` and `requireRole` middleware for later protected routes.

## Gemini assistant

The **Enhance note**, **Add an example**, and **Summarize** buttons send the current note title and content to Google Gemini when clicked. The response is shown in the app and can be added to the note.

The server reads `API_KEY` from `.env`; keep this file private and never put the key in browser code. `.env` is ignored by Git. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` in `.env` to use another Gemini model. Assistant requests require an internet connection and may use your Google AI API quota. Avoid sending sensitive note content.

## Google sign-in

Add the Firebase Web app config values to `.env` using the `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, and `FIREBASE_APP_ID` names shown in `.env.example`, then restart the server. These are Firebase client configuration values, not an Admin SDK service-account key. The server exposes only these whitelisted web config values to the browser. In Firebase Authentication settings, enable Google and add `localhost` to Authorized domains.

Google sign-in authenticates the user with Firebase. Notes are still saved in this browser's local storage; sign-in does not sync notes to Firebase.
