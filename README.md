# 📚 Vidhya Sarthi

**A small, browser-based AI notes app for students.** Write and organize notes, then use Google Gemini to enhance, summarize, or add examples to them.

## ✨ Features

- 🔍 Searchable notes
- 📁 Folders and ⭐ favorites
- 📊 Seven-day activity chart and 🔥 writing streak
- 🔗 Note sharing
- 💾 JSON backup and export
- 🤖 Gemini assistant: **Enhance note**, **Add an example**, **Summarize**
- 🔐 Google sign-in with Firebase Authentication
- 🧑‍🏫 Doubt-Solving Chatbot API (Phase 1): JWT authentication with student and teacher roles

## 🛠️ Tech Stack

- **Runtime:** Node.js 18+
- **AI:** Google Gemini API
- **Auth (web app):** Firebase Authentication (Google sign-in)
- **Auth (API service):** Express, MongoDB Atlas, JWT
- **Storage (notes):** Browser local storage

## 🚀 Getting Started

### 1. Install and configure

```sh
npm install
```

Create a `.env` file using `.env.example` as a guide. **Never commit `.env`**; it is ignored by Git.

| Variable                                                                             | Purpose                                                |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| `GEMINI_API_KEY` (or legacy `API_KEY`)                                               | Gemini API key (server-side only)                      |
| `GEMINI_MODEL`                                                                       | Optional. Defaults to `gemini-3.5-flash-lite`          |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` | Firebase Web app config for Google sign-in             |
| `MONGODB_URI`                                                                        | MongoDB Atlas connection string (auth API)             |
| `JWT_SECRET`                                                                         | Private secret for signing tokens (auth API)           |
| `TEACHER_INVITE_CODE`                                                                | Private code required to register a teacher (auth API) |

### 2. Run the notes app

```sh
node server.js
```

- 3D welcome page: <http://localhost:3000>
- Notes app: <http://localhost:3000/notes>

> The AI features need the local server. Opening an HTML file directly will not work.

## Deploying to Vercel

Import this folder as the project root. The 3D welcome page is served at `/` and `/welcome`; the notes app is available at `/notes`. The `/api/assist` and `/api/firebase-config` endpoints run as Vercel Functions. In Vercel **Project Settings → Environment Variables**, set `GEMINI_API_KEY` (or legacy `API_KEY`) to a valid Google AI Studio API key and enable it for **Production** (and Preview/Development if needed). Redeploy after changing environment variables. Also verify the Generative Language API is enabled and that the key's API restrictions allow it. Since Gemini is called server-to-server, do not restrict this key to website HTTP referrers. Add the Firebase web config variables there to enable Google sign-in.

### 3. Run the authentication API (optional)

The auth API is a separate Express service in `server/` and does not replace the notes app server.

```sh
npm run auth:dev
```

It listens on <http://localhost:4000> by default.

## 💾 Saving Notes

Notes and folders are stored in your browser's local storage and are **not synced to an account**. Use the export button in the lower-left profile area to download a JSON backup. The starter notes are sample content, and any changes you make are saved locally.

## 🤖 Gemini Assistant

The **Enhance note**, **Add an example**, and **Summarize** buttons send the current note title and content to Google Gemini. The response appears in the app and can be added to the note.

- The server reads `GEMINI_API_KEY` (or legacy `API_KEY`) from `.env`; the key is never exposed in browser code.
- Requests need an internet connection and may use your Google AI API quota.
- ⚠️ Avoid sending sensitive note content.

## 🔐 Google Sign-In

1. Add the Firebase Web app config values to `.env` (see the table above) and restart the server.
2. In Firebase Authentication, enable **Google** and add `localhost` to **Authorized domains**.

These are Firebase client config values, not an Admin SDK service-account key. Sign-in authenticates the user only; notes are still saved in local storage.

## 🧑‍🏫 Doubt-Solving Chatbot API (Phase 1)

| Method | Endpoint             | Description                                                                                           |
| ------ | -------------------- | ----------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register` | Create a student account, or a teacher account with `role: "teacher"` and the configured `inviteCode` |
| POST   | `/api/auth/login`    | Log in with email and password; returns a JWT and the user's public profile                           |

Requests and responses are JSON in the form `{ "success": boolean, "message": string }`. A successful login also returns `token` and `user`. The `verifyToken` and `requireRole` middleware are provided for future protected routes.

## 📸 Screenshots

_Add screenshots here._

## 👤 Author

**Madhav Sharma** · [@madhavsharma2007](https://github.com/madhavsharma2007)
