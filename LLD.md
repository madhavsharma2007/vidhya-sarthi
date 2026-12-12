# Low-Level Design (LLD)

## 1. Purpose

This document provides implementation-level details for the current Vidhya Sarthi codebase. It describes module responsibilities, state, data structures, algorithms, endpoints, event flows, and test considerations.

## 2. File map

| File | Responsibility |
|---|---|
| `index.html` | 3D welcome page and static script/style loading |
| `styles.css` | Welcome page layout and responsive visual states |
| `notes.html` | Notes workspace DOM structure and static script/style loading |
| `notes.css` | Notes workspace layout and responsive visual states |
| `notes.js` | Note state, browser storage, rendering, and note interactions |
| `firebase-auth.js` | Firebase configuration loading and Google authentication |
| `server.js` | Static HTTP server and Gemini/Firebase API endpoints |
| `server/server.js` | Express authentication API startup and MongoDB connection |
| `server/app.js` | Express middleware and authentication routes |
| `server/models/User.js` | Mongoose user schema |
| `server/controllers/authController.js` | Registration and login handlers |
| `server/routes/authRoutes.js` | Authentication route declarations |
| `server/middleware/authMiddleware.js` | JWT verification and role authorization |
| `server/middleware/errorHandler.js` | JSON not-found and global error responses |
| `server/config/database.js` | MongoDB connection helper |
| `package.json` | Node scripts and package metadata |
| `.env.example` | Environment variable template |
| `README.md` | Setup and usage documentation |

## 3. Browser application state

### 3.1 Constants

```javascript
STORAGE_KEY = 'mindgarden.notes.v1'
FOLDERS_KEY = 'mindgarden.folders.v1'
```

Default folders:

```javascript
[
  { name: 'Biology', color: 'green' },
  { name: 'Ideas', color: 'blue' },
  { name: 'Reading list', color: 'pink' },
  { name: 'Personal', color: 'purple' }
]
```

### 3.2 Mutable state

```javascript
let folders
let notes
let activeFilter = 'all'
let activeNoteId
let query = ''
let toastTimer
let assistantRequestId = 0
```

`activeFilter` values:

- `all`
- `favorites`
- `recent`
- `folder:<folder-name>`

## 4. Storage behavior

### 4.1 `readStorage(key, fallback)`

- Calls `localStorage.getItem(key)`.
- Parses JSON when the value exists.
- Returns the fallback and logs an error on read or parse failure.
- No migration logic is implemented.

### 4.2 Initialization

1. Read folders.
2. If folders is not an array or contains an invalid entry, reset to `defaultFolders`.
3. Read notes.
4. If notes is not an array, use starter notes.
5. Set `activeNoteId` to the first note ID or `null`.

### 4.3 `save()`

- Writes both notes and folders as JSON.
- On failure, logs an error and calls `showToast`.
- The app does not maintain an in-memory-only save queue.

## 5. Note model

```typescript
interface Note {
  id: string;
  title: string;
  folder: string;
  body: string;
  updatedAt: string;
  favorite: boolean;
}
```

Starter IDs are fixed strings. New IDs use `crypto.randomUUID()` when available. Fallback format:

```text
note-<timestamp>-<random-suffix>
```

## 6. Rendering

### 6.1 `render()`

Calls:

1. `renderNotes()`
2. `renderEditor()`
3. `renderStreak()`

### 6.2 `renderFolders()`

- Counts notes by folder name.
- Adds a folder button for every configured folder.
- Rebuilds the editor's folder select options.
- Uses `Unsorted` for an empty folder value.

### 6.3 `getVisibleNotes()`

Algorithm:

1. Copy `notes`.
2. Apply favorite, recent, or folder filter.
3. Apply title, body, and folder substring search.
4. Sort descending by `updatedAt`.
5. The recent filter is limited to five entries.

Search normalization:

```javascript
combined = `${note.title} ${note.body} ${note.folder}`.toLocaleLowerCase()
query = query.trim().toLocaleLowerCase()
```

### 6.4 `renderNotes()`

- Generates filter heading text.
- Updates breadcrumb and note count.
- Escapes note values before HTML rendering.
- Displays a favorite heart for favorite notes.
- Shows a contextual empty state.
- Calls `renderFolders()` to refresh counts and options.

### 6.5 `renderEditor()`

- Sets editor visibility based on `activeNote()`.
- Copies title, body, folder, word count, favorite state, and edited label to DOM values.
- Hides prior assistant output on note selection or rerender.

### 6.6 `renderStreak()`

1. Build a set of local `Date.toDateString()` values from note timestamps.
2. Start at today.
3. If today has no activity, move to yesterday.
4. Increment while each consecutive date exists.
5. Render the last seven calendar dates.

The activity bar is 31 px for today and 23 px for earlier active days; inactive days are 6 px.

## 7. Note operations

### 7.1 `createNote()`

Creates:

```javascript
{
  id,
  title: '',
  folder: '',
  body: '',
  updatedAt: new Date().toISOString(),
  favorite: false
}
```

Then:

- Prepends it to `notes`
- Sets active filter to `all`
- Selects the new note
- Saves and rerenders
- Focuses the title field

### 7.2 `updateActiveNote(field, value)`

- Updates one allowed field on the active note.
- Updates `updatedAt`.
- Saves.
- Updates word count and edited label.
- Rerenders note cards and streak.

### 7.3 Delete

- Requires `window.confirm`.
- Removes the note by ID.
- Selects the first remaining note.
- Saves and rerenders.
- Shows `Note deleted.` toast.

### 7.4 Favorite

- Toggles boolean favorite on the active note.
- Saves and rerenders full UI.

## 8. Search, filters, and navigation

### 8.1 Search

The search input updates `query` and rerenders only `renderNotes()`.

### 8.2 Navigation

Click handling on `.navigation`:

- `data-filter` sets active filter and nav classes.
- `data-folder` sets `folder:<name>` and removes nav active classes.

Folder and filter changes do not alter the active note.

## 9. Folder operations

- Prompt for a folder name.
- Trim surrounding whitespace.
- Reject empty names.
- Compare existing names with `toLocaleLowerCase()`.
- Add `{ name, color }`.
- Save and rerender folders.

Folders cannot be renamed or deleted.

## 10. Assistant flow

### 10.1 `requestAssistant(action)`

1. Verify an active note exists.
2. If protocol is `file:`, show a server-required message.
3. Increment `assistantRequestId`.
4. Disable all assistant buttons.
5. Show a loading line.
6. POST to `/api/assist`.
7. Parse text as JSON.
8. Reject non-OK responses.
9. Ignore stale responses if request ID or active note ID changed.
10. Render heading, text, and Add to note button.
11. Re-enable all assistant buttons.

### 10.2 Insert assistant text

- Finds target note by the button's `data.noteId`.
- Finds `.assistant-answer`.
- Separates text from existing body with `\n\n` if body is non-empty.
- Appends text.
- Updates editor and calls `updateActiveNote`.
- Hides the response and shows toast.

## 11. Sharing

The share payload is:

```text
<title-or-Untitled-note>

<body>
```

Behavior:

1. Use `navigator.share` when available.
2. Otherwise use `navigator.clipboard.writeText`.
3. If clipboard is unavailable, show unsupported toast.
4. Ignore `AbortError`; report other failures.

## 12. Export

Creates:

```javascript
{
  exportedAt: new Date().toISOString(),
  folders,
  notes
}
```

Uses:

- `Blob` with `application/json`
- Two-space JSON indentation
- File name `vidhya-sarthi-notes-YYYY-MM-DD.json`
- Temporary object URL

The URL is revoked immediately after `link.click()`.

## 13. Keyboard shortcuts

| Shortcut | Behavior |
|---|---|
| Ctrl/Cmd+N | Create note and prevent browser default |
| Ctrl/Cmd+K | Focus search and prevent browser default |

## 14. Server design

### 14.1 Startup

- `ROOT` is `server.js` directory.
- `PORT` defaults to `3000`.
- `MODEL` defaults to `gemini-3.5-flash-lite`.
- `MAX_REQUEST_SIZE` is `100 * 1024`.
- `.env` is loaded before the server starts.
- Server listens on `127.0.0.1`.

### 14.2 Environment loader

`loadEnvFile()`:

- Reads `<root>/.env`.
- Supports `KEY=value` and `KEY:value`.
- Skips comments and existing process environment values.
- Removes surrounding quotes.
- Sets only absent environment values.

### 14.3 Static file allowlist

```text
/             -> index.html
/index.html   -> index.html
/notes        -> notes.html
/notes.html   -> notes.html
/welcome      -> index.html
/styles.css   -> styles.css
/app.js       -> app.js
/notes.css    -> notes.css
/notes.js     -> notes.js
/firebase-auth.js -> firebase-auth.js
```

Responses:

- `GET` or `HEAD` only
- Unknown path: `404`
- File read failure: `500`
- Unsupported method: `405`

Static responses set `X-Content-Type-Options: nosniff` and `no-store`.

## 15. Server endpoints

### 15.1 `GET /api/firebase-config`

Uses `FIREBASE_CONFIG_FIELDS`:

| Browser field | Environment variable |
|---|---|
| `apiKey` | `FIREBASE_API_KEY` |
| `authDomain` | `FIREBASE_AUTH_DOMAIN` |
| `projectId` | `FIREBASE_PROJECT_ID` |
| `appId` | `FIREBASE_APP_ID` |
| `storageBucket` | `FIREBASE_STORAGE_BUCKET` |
| `messagingSenderId` | `FIREBASE_MESSAGING_SENDER_ID` |
| `measurementId` | `FIREBASE_MEASUREMENT_ID` |

Required fields are `apiKey`, `authDomain`, `projectId`, and `appId`.

### 15.2 `POST /api/assist`

`readJson(request)`:

- Accumulates UTF-8 chunks.
- Rejects when size exceeds 100 KB.
- Parses JSON on `end`.
- Rejects malformed JSON.

Validation order:

1. Valid JSON body
2. Supported action
3. String title and body
4. At least one non-empty field
5. API key present

Supported action instructions:

- `enhance`: improve clarity and structure.
- `example`: provide one accurate real-world example.
- `summarize`: summarize in accurate bullets.

Prompt structure:

```text
<action instruction>

The following is user-provided note content...
<JSON { title, content }>
```

Gemini request:

- Endpoint: Google Generative Language `v1beta`
- Method: POST
- API key header: `x-goog-api-key`
- System instruction defines a careful study assistant.
- Max output: `2048` tokens
- Temperature: `0.4`
- Timeout: `60,000` ms

Response extraction:

```javascript
data.candidates[0].content.parts.map(part => part.text || '').join('').trim()
```

## 16. Server error mapping

| Condition | Status |
|---|---|
| Oversized body | 413 |
| Invalid JSON | 400 |
| Unsupported action | 400 |
| Invalid title/body | 400 |
| Empty title and body | 400 |
| Missing API key | 503 |
| Network or timeout | 502 |
| Gemini 401/403 | 502 |
| Gemini 429 | 429 |
| Other Gemini upstream failure | 502 |
| Malformed Gemini JSON | 502 |
| No Gemini text | 502 |

For upstream 401/403, the server logs status and returns key/configuration guidance.

## 16. Express authentication API (Phase 1)

### 16.1 Startup and configuration

- Start independently with `npm run auth:dev`; the existing `npm run dev` remains the notes app.
- `server/server.js` loads the root `.env`, connects to `MONGODB_URI`, then starts Express.
- `PORT` defaults to `4000`; `CLIENT_URL` defaults to the Vite origin `http://localhost:5173`.
- `JWT_SECRET` is required. `JWT_EXPIRES_IN` defaults to `1d`.
- `TEACHER_INVITE_CODE` is required only when registering a teacher.

### 16.2 User model

```text
name: trimmed string
email: lowercase, unique string
passwordHash: bcrypt hash (excluded from normal queries and JSON)
role: "student" | "teacher" (defaults to "student")
```

### 16.3 `POST /api/auth/register`

Student request:

```json
{ "name": "A Student", "email": "student@example.com", "password": "a-secure-password" }
```

Teacher registration also includes `"role": "teacher"` and `"inviteCode": "<configured code>"`. The invite code is validated on the server and is not saved with the user.

Success returns HTTP `201`, `{ "success": true, "message": "...", "user": { "id", "name", "email", "role" } }`. Invalid input returns `400`, invalid/missing teacher invite returns `403`, duplicate email returns `409`.

### 16.4 `POST /api/auth/login`

Request: `{ "email": "student@example.com", "password": "a-secure-password" }`.

Success returns HTTP `200` with `{ "success": true, "message": "...", "token": "<JWT>", "user": { "id", "name", "email", "role" } }`. Invalid credentials return `401`; invalid input returns `400`. The JWT carries `userId` and `role`.

### 16.5 Authorization middleware and errors

- `verifyToken` accepts `Authorization: Bearer <JWT>`, then sets `req.user` with validated `userId` and role; missing or invalid tokens return `401`.
- `requireRole("student" | "teacher")` rejects a different role with `403`.
- Unknown routes return JSON `404`; the global error handler logs server errors and returns JSON `500` without exposing internals.
- API error bodies use `{ "success": false, "message": "..." }`.

## 17. Firebase authentication module

### 17.1 Initialization

1. If protocol is `file:`, disable sign-in and show server instruction.
2. Fetch `/api/firebase-config`.
3. Parse JSON.
4. If required fields are missing, disable sign-in and list missing environment names.
5. Dynamically import Firebase app and authentication modules from the gstatic CDN.
6. Initialize app and auth.
7. Configure Google provider with `prompt: select_account`.
8. Register auth-state listener.

### 17.2 Auth UI

Signed out:

- Profile name: `Your study space`
- Status: `Notes stay on this device`
- Avatar: `Y`
- Sign-in visible
- Sign-out hidden

Signed in:

- Profile name: display name, email, or `Signed in`
- Status remains `Notes stay on this device`
- Avatar uses photo or first initial
- Sign-in hidden
- Sign-out visible

### 17.3 Error mapping

| Firebase error | UI message |
|---|---|
| `auth/unauthorized-domain` | Add localhost to authorized domains |
| `auth/popup-blocked` | Allow pop-ups |
| Any other sign-in error | Include Firebase error code |

## 18. HTML and accessibility hooks

Important DOM IDs:

- `note-title`
- `note-body`
- `note-folder`
- `notes-list`
- `folder-list`
- `search-input`
- `favorite-note`
- `delete-note`
- `share-note`
- `export-notes`
- `enhance-note`
- `add-example`
- `summarize-note`
- `assistant-result`
- `streak-count`
- `streak-chart`
- `toast`

Important ARIA and state attributes include:

- `aria-live="polite"` for assistant results and toast
- `aria-label` for icon and action buttons
- `hidden` for panes and results
- Button `disabled` states during API operations

## 19. Edge cases

| Case | Handling |
|---|---|
| No notes | Empty editor shown |
| No search matches | Empty-list message |
| Invalid local JSON | Reset affected data |
| Duplicate folder name | Prevent creation |
| Active note deleted | Select first or `null` |
| Assistant response after note switch | Discard stale response |
| Body is empty | Append assistant text without separator |
| Sharing cancelled | No error toast |
| Clipboard unavailable | Explain sharing unavailable |
| Direct file protocol | Disable external browser features clearly |

## 20. Test plan

### 20.1 Notes tests

- First launch creates default folders and starter notes.
- Refresh preserves data.
- Invalid stored JSON falls back safely.
- Create, edit, favorite, assign, and delete notes.
- Delete confirmation cancel leaves note unchanged.

### 20.2 Filters and search

- All/favorites/recent/folder filters return correct lists.
- Search matches title, body, and folder name.
- Combined filter and search is intersection-based.
- Recent filter returns at most five notes.

### 20.3 Streak tests

- Today-only activity returns `1`.
- Four consecutive days returns `4`.
- Gap breaks streak.
- Yesterday-only activity starts streak at `1`.

### 20.4 Storage tests

- Read/write failures do not crash UI.
- Both notes and folders are included in save operations.

### 20.5 Assistant tests

- Missing key returns `503`.
- Oversized request returns `413`.
- Invalid action and fields return `400`.
- Gemini 429, timeout, and empty result are handled.
- Stale response is ignored after note switch.
- Add to note appends the exact response.

### 20.6 Firebase tests

- Missing required fields disables sign-in.
- Signed-out, loading, signed-in, and error states render.
- Sign-out does not alter local notes.

### 20.7 Server tests

- Static allowlist serves assets.
- Unknown path returns `404`.
- Unsupported method returns `405`.
- `.env` secrets are not served.
