# Vidhya Sarthi

Vidhya Sarthi is a small, browser-based AI notes app prototype. It includes searchable notes, folders, favorites, a seven-day activity chart, a writing streak, note sharing, and JSON backups.

## Run it

Install Node.js 18 or later, then start the local app server from this folder:

```sh
node server.js
```

Open `http://localhost:3000`. The app needs the local server for its Gemini assistant; opening `index.html` directly will not provide AI features.

## Saving notes

Notes and folders are stored in this browser's local storage and are not synced to an account. Use the export button in the lower-left profile area to download a JSON backup.

The starter notes are sample content included to make the first launch feel useful. Changes you make are saved locally.

## Gemini assistant

The **Enhance note**, **Add an example**, and **Summarize** buttons send the current note title and content to Google Gemini when clicked. The response is shown in the app and can be added to the note.

The server reads `API_KEY` from `.env`; keep this file private and never put the key in browser code. `.env` is ignored by Git. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` in `.env` to use another Gemini model. Assistant requests require an internet connection and may use your Google AI API quota. Avoid sending sensitive note content.

## Google sign-in

Add the Firebase Web app config values to `.env` using the `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, and `FIREBASE_APP_ID` names shown in `.env.example`, then restart the server. These are Firebase client configuration values, not an Admin SDK service-account key. The server exposes only these whitelisted web config values to the browser. In Firebase Authentication settings, enable Google and add `localhost` to Authorized domains.

Google sign-in authenticates the user with Firebase. Notes are still saved in this browser's local storage; sign-in does not sync notes to Firebase.
