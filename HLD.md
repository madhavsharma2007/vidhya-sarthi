# High-Level Design (HLD)

## 1. Purpose

This document describes the system-level architecture of Vidhya Sarthi, major components, external dependencies, data boundaries, and operational flows.

## 2. System summary

Vidhya Sarthi is a small client-server web application:

- The browser is the primary application runtime.
- A built-in Node.js HTTP server serves static assets and secure API endpoints.
- Notes and folders are stored in browser `localStorage`.
- Google Gemini processes explicit assistant requests.
- Firebase Authentication optionally authenticates Google users.

```text
+---------------------- Browser -----------------------+
| index.html + styles.css: 3D welcome page             |
| notes.html + notes.css: study notes workspace        |
| notes.js: notes, folders, filters, search, streak     |
| firebase-auth.js: optional Google authentication     |
| localStorage: notes and folders                      |
+-----------+----------------------+-------------------+
            |                      |
       static assets         JSON APIs
            |                      |
 +----------v----------------------v------------------+
 | Node.js HTTP server (server.js)                    |
 | Static file server                                  |
 | /api/firebase-config                                |
 | /api/assist                                         |
 +----------------------+-----------------------------+
                        |
          +-------------+--------------+
          |                            |
  Google Gemini API            Firebase Auth SDK
  / through server             / loaded by browser

 +-------------------+
 | Express auth API  |
 | JWT + MongoDB     |
 | :4000             |
 +-------------------+
```

## 3. Architectural style

The application uses a thin-server architecture:

- The server has no application database.
- The browser owns all note state.
- Server responsibilities are limited to static hosting and proxying configured external APIs/configuration.
- The Gemini API key is not exposed to browser JavaScript.
- Firebase sign-in is performed by Firebase client SDKs loaded in the browser.
- A separate Express service under `server/` provides the Phase 1 MongoDB-backed student/teacher authentication API on port 4000.

## 4. Component design

### 4.1 Browser shell

**Responsibility:** Page structure and visual layout.

- `index.html` and `styles.css` provide the 3D welcome page.
- `notes.html` defines the three-pane workspace: sidebar, note list, and editor.
- `notes.css` provides responsive desktop, tablet, and compact layouts.
- Browser support is not required for a framework or build process.

### 4.2 Notes application (`notes.js`)

**Responsibility:** Local note and UI state.

Key state:

- `notes`
- `folders`
- `activeFilter`
- `activeNoteId`
- `query`
- `assistantRequestId`

Key feature areas:

- Browser storage access
- CRUD operations for notes
- Folder creation and assignment
- Search and filters
- Activity streak calculation
- JSON export
- Web Share/Clipboard integration
- Gemini assistant request lifecycle

### 4.3 Authentication module (`firebase-auth.js`)

**Responsibility:** Optional Google sign-in.

- Fetches whitelisted Web configuration from the server.
- Dynamically imports Firebase modules from Google's CDN.
- Initializes Firebase and Firebase Authentication.
- Uses an auth-state listener for signed-in and signed-out UI.
- Uses a popup-based Google sign-in flow.
- Does not read or write note data.

### 4.4 Node HTTP server (`server.js`)

**Responsibility:** Local hosting and external API gateway.

- Loads `.env` values.
- Serves a fixed allowlist of static files.
- Serves Firebase Web configuration.
- Validates assistant requests.
- Calls Google Gemini through HTTPS.
- Converts upstream outcomes into JSON responses.

### 4.5 Express authentication API (`server/`)

**Responsibility:** Phase 1 account creation, login, and reusable authorization middleware.

- Uses Mongoose to persist users in MongoDB.
- Hashes passwords with bcrypt before storage.
- Issues JWTs containing `userId` and `role`.
- Requires the configured teacher invite code for teacher registration.
- Runs separately from the existing static/Gemini server.

## 5. Runtime processes

### 5.1 Application startup

1. User starts `node server.js`.
2. Server loads environment variables and static file configuration.
3. Server listens on `127.0.0.1:3000`, or the `PORT` environment variable.
4. Browser loads `notes.html`, `notes.css`, `notes.js`, and `firebase-auth.js`.
5. `notes.js` restores notes and folders or initializes starter data.
6. `firebase-auth.js` fetches `/api/firebase-config`.

### 5.2 Note editing

1. User types in the title or body.
2. `notes.js` updates the active note object.
3. `updatedAt` is set to the current timestamp.
4. Notes and folders are saved to `localStorage`.
5. List and streak views are rerendered.

### 5.3 Gemini assistant

1. User chooses one of three assistant actions.
2. Browser posts title, body, and action to `/api/assist`.
3. Server validates action and text fields.
4. Server constructs a prompt and calls Gemini with the configured model.
5. Server extracts the first candidate text response.
6. Browser renders the response.
7. The user may append the response to the active note.

### 5.4 Google sign-in

1. Browser requests `/api/firebase-config`.
2. Server returns a Firebase Web configuration only if required fields exist.
3. Browser imports Firebase SDK modules.
4. Firebase popup sign-in or sign-out updates the profile UI.
5. Note state remains unchanged.

### 5.5 JSON export

1. Browser builds an object containing an export timestamp, folders, and notes.
2. Browser creates a JSON blob and downloads it through a temporary link.
3. The temporary object URL is revoked.

## 6. Data model

### 6.1 Browser persistence

```text
mindgarden.notes.v1
[
  {
    id: string,
    title: string,
    folder: string,
    body: string,
    updatedAt: string,
    favorite: boolean
  }
]

mindgarden.folders.v1
[
  { name: string, color: string }
]
```

### 6.2 External data

- Gemini requests contain active note title and body.
- Firebase receives standard Firebase Authentication profile/session data.
- The app sends no note data to Firebase.

## 7. API contracts

### `GET /api/firebase-config`

**Success**

```json
{
  "configured": true,
  "missing": [],
  "config": {
    "apiKey": "...",
    "authDomain": "...",
    "projectId": "...",
    "appId": "..."
  }
}
```

**Missing configuration**

```json
{
  "configured": false,
  "missing": ["FIREBASE_API_KEY"],
  "config": null
}
```

### `POST /api/assist`

**Request**

```json
{
  "action": "enhance",
  "title": "Photosynthesis",
  "body": "Plants turn sunlight into food."
}
```

**Success**

```json
{
  "text": "..."
}
```

**Error**

```json
{
  "error": "Human-readable error"
}
```

## 8. Security design

### 8.1 Secrets

- `API_KEY` and optional model settings are read from `.env`.
- `.env` is excluded from Git and is not in the static file allowlist.
- Firebase values are Web configuration values and are whitelisted before delivery.

### 8.2 Input validation

- Assistant action must be `enhance`, `example`, or `summarize`.
- Title and body must be strings.
- Empty title and body together are rejected.
- Request body is limited to 100 KB.
- JSON parsing and content type failures are reported clearly.

### 8.3 Output safety

- Note fields are escaped before insertion into list HTML.
- Assistant text is inserted with `textContent`, not `innerHTML`.
- Security headers include `no-store`, `nosniff`, and JSON content types.

### 8.4 Network boundary

- Gemini calls use a 60-second timeout.
- External calls fail into explicit `502`, `429`, `503`, or upstream statuses.
- Gemini note content is explicitly identified as untrusted source material.

## 9. Reliability and failure handling

| Failure | Response |
|---|---|
| Missing Gemini key | HTTP 503 with configuration message |
| Gemini unreachable or timeout | HTTP 502 |
| Gemini 429 | HTTP 429 |
| Invalid Gemini key | HTTP 502 with configuration guidance |
| Empty or unreadable Gemini result | HTTP 502 |
| Oversized request | HTTP 413 |
| Invalid JSON or fields | HTTP 400 |
| Missing Firebase fields | Sign-in disabled with missing field names |
| `localStorage` unavailable | Log error and show toast |

## 10. Scalability and deployment

The current deployment is designed for a local or single-user process:

- Server binds to loopback and is not intended as a public server.
- No database, queues, sessions, or shared cache are required.
- Static files are read asynchronously from disk.
- Gemini requests are handled per request.
- There is no server-side note state or authentication session state.

For broader deployment, add:

- HTTPS and a public host
- Secret management
- CORS and origin policy if separated
- Rate limiting
- Structured logging
- Persistent note storage
- Firebase ID-token verification only if server-protected note features are introduced
- A production process manager

## 11. Maintainability

The code is organized around:

- A fixed static file allowlist
- A centralized Gemini action instruction map
- A centralized Firebase environment field map
- DOM element caching in `notes.js`
- Render functions for notes, editor, folders, and streak
- Event delegation and direct listeners for UI interaction

## 12. Known implementation boundaries

- No server-side note storage exists.
- Export exists, but import does not.
- Folder deletion and rename do not exist.
- Sorting is fixed by recently edited order despite a labeled sort control.
- The app's minimum layout width is 760 px except for the compact breakpoint.
- Firebase authentication state is independent of local note state.

## 13. Operational prerequisites

- Node.js 18 or later
- Internet access for Gemini and Firebase CDN
- Gemini API key for assistant features
- Firebase Web app settings for Google sign-in
- Authorized `localhost` domain in Firebase Authentication
