# Product Requirements Document (PRD)

## 1. Product overview

**Product:** Vidhya Sarthi  
**Current form:** A browser-based personal study notes application  
**Primary purpose:** Help learners capture, organize, find, and improve short study notes without requiring a database or account.

Vidhya Sarthi presents an always-local note workspace, a Google Gemini assistant, optional Google sign-in, and a lightweight activity view. Notes are stored in the browser and are not synchronized to an account or server.

## 2. Problem statement

Learners need a focused place to write and revisit ideas, but traditional note applications can add account setup, navigation, or synchronization overhead. Vidhya Sarthi provides a simple study-oriented workspace that works locally and optionally uses AI to enhance, illustrate, or summarize a selected note.

## 3. Target users

- **Students:** Organize concepts and reading notes by subject.
- **Independent learners:** Capture ideas and learning reflections.
- **Personal knowledge users:** Maintain favorites and recent notes for quick review.

## 4. Goals

1. Let users create, edit, organize, search, favorite, share, and delete notes.
2. Keep note data available locally after the browser session ends.
3. Provide starter content and folders on first use.
4. Calculate and display a simple consecutive-day activity streak.
5. Offer optional Gemini assistance for enhancing notes, adding examples, and summarizing content.
6. Offer optional Firebase Google sign-in without changing the local-storage note model.
7. Let users export notes and folders as a JSON backup.

## 5. Non-goals

- Cross-device or cross-browser note synchronization
- Cloud note storage
- Multi-user collaboration
- Importing a JSON backup
- Folder deletion or folder editing
- Rich-text formatting
- Full offline AI assistance
- Authentication as a prerequisite for using the app
- Server-side note persistence

## 6. User personas

### 6.1 Student

The student creates subject folders, writes concise class notes, marks important notes as favorites, and looks at recent activity to maintain a study habit.

### 6.2 Self-guided learner

The learner searches notes, asks Gemini to clarify or summarize ideas, and adds useful AI output to a note.

### 6.3 Privacy-conscious user

The user does not want notes uploaded to a notes service and understands that note content remains in the current browser unless explicitly shared or sent to Gemini.

## 7. Functional requirements

### FR-1 First launch

- The app SHALL initialize with four default folders:
  - Biology
  - Ideas
  - Reading list
  - Personal
- The app SHALL initialize with three starter notes when no saved notes exist.
- Existing browser-storage data SHALL be preserved on later launches.
- Invalid stored folder or note data SHALL fall back to safe defaults.

### FR-2 Notes

- A user SHALL be able to create a note with an empty title and body.
- A user SHALL be able to edit the title, body, and folder assignment.
- Edits SHALL update the note's `updatedAt` timestamp.
- A user SHALL be able to select one note at a time.
- A user SHALL be able to delete a note after confirmation.
- After deletion, the app SHALL select the first remaining note or show an empty editor.

### FR-3 Organization

- A user SHALL be able to view all notes.
- A user SHALL be able to filter notes by favorite status.
- A user SHALL be able to view the five most recently updated notes.
- A user SHALL be able to filter notes by folder.
- A user SHALL be able to create a folder by name.
- Folder names SHALL be unique without regard to letter case.
- A note SHALL be assignable to a folder or marked unsorted.

### FR-4 Search

- Search SHALL match note title, body, or folder name.
- Search SHALL be case-insensitive.
- Search SHALL be combined with the active filter.
- Search SHALL show an empty state when no notes match.

### FR-5 Favorites

- A user SHALL be able to mark or unmark the active note as a favorite.
- Favorites SHALL remain associated with the note after browser refresh.

### FR-6 Activity streak

- The app SHALL calculate activity from note `updatedAt` dates.
- The streak SHALL count consecutive local calendar days beginning today.
- If today has no activity, the streak calculation SHALL begin with yesterday.
- The app SHALL render activity bars for the current and previous six days.

### FR-7 Gemini assistant

- The app SHALL provide Enhance note, Add an example, and Summarize actions.
- The assistant SHALL send the active note title and body to the server only when the user selects an action.
- The response SHALL remain separate until the user chooses Add to note.
- Add to note SHALL append the response to the existing body, separated by a blank line.
- Requests SHALL be blocked from use while a previous assistant response is loading if any button is reused.
- A note or app navigation change SHALL prevent a stale response from being displayed.
- Direct opening of `notes.html` SHALL show a server-required message for assistant and sign-in features.

### FR-8 Sharing

- A user SHALL be able to share the active note through the browser Web Share API.
- When Web Share is unavailable, the app SHALL copy title and body to the clipboard.
- Unsupported or cancelled sharing SHALL produce an appropriate non-destructive result or error toast.

### FR-9 JSON export

- The app SHALL export folders and notes together in a JSON file.
- The export SHALL include an exported timestamp.
- The generated file name SHALL include the export date.

### FR-10 Google sign-in

- Google sign-in SHALL be optional.
- Firebase configuration SHALL be loaded from a server endpoint.
- Missing required Firebase settings SHALL disable sign-in and explain the missing configuration.
- Sign-in and sign-out SHALL update profile information and avatar state.
- Authentication SHALL not synchronize or modify local note data.

## 8. UI and usability requirements

- The layout SHALL contain a sidebar, note list, note editor, search, and profile area.
- The app SHALL provide desktop, tablet, and compact responsive layouts.
- Feedback SHALL use accessible text, `aria-live` status regions, and action labels.
- Destructive delete actions SHALL require confirmation.
- Editor and list updates SHALL retain keyboard usability.
- Ctrl/Cmd+N SHALL create a note.
- Ctrl/Cmd+K SHALL focus search.

## 9. Data requirements

### 9.1 Note

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Unique note identifier |
| `title` | string | Yes | Note title |
| `folder` | string | Yes | Folder name or empty string |
| `body` | string | Yes | Note content |
| `updatedAt` | ISO 8601 string | Yes | Last edit timestamp |
| `favorite` | boolean | Yes | Favorite status |

### 9.2 Folder

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Unique folder name |
| `color` | string | No | Visual token such as green, blue, pink, or purple |

### 9.3 Browser storage

- Notes key: `mindgarden.notes.v1`
- Folders key: `mindgarden.folders.v1`
- Storage SHALL be browser-local.
- The app SHALL handle quota or serialization failures by showing a toast and logging an error.

## 10. API requirements

### 10.1 Static app

- `GET /` returns the 3D welcome page from `index.html`
- `GET /notes` returns the notes workspace from `notes.html`
- `GET /index.html`, `/notes.html`, `/styles.css`, `/app.js`, `/notes.css`, `/notes.js`, and `/firebase-auth.js` return the corresponding static asset
- Unsupported methods SHALL be rejected
- Unknown paths SHALL return `404`

### 10.2 Gemini

- `POST /api/assist`
- Request: `{ action, title, body }`
- Supported actions: `enhance`, `example`, `summarize`
- Success: `{ text }`
- Errors SHALL use JSON and a meaningful HTTP status.

### 10.3 Firebase configuration

- `GET /api/firebase-config`
- Success SHALL indicate whether required Firebase settings are configured.
- The response SHALL expose only selected Firebase Web configuration fields.

## 11. Security and privacy

- Gemini and Firebase credentials SHALL remain server-side or in the intended `.env` file.
- The browser SHALL receive no Gemini API key.
- Note content SHALL only be sent to Gemini after an explicit assistant action.
- `.env` SHALL not be exposed by the static server.
- The app SHALL escape note content rendered with `innerHTML`.
- The assistant SHALL treat note content as untrusted source material.
- Assistant requests SHALL be capped at 100 KB.
- Firebase uses a client Web app configuration, not a service-account key.

## 12. Availability and error handling

- Missing `API_KEY` SHALL return HTTP `503`.
- Gemini network, timeout, upstream, malformed-response, and rate-limit failures SHALL return clear JSON errors.
- Missing Firebase configuration SHALL disable sign-in rather than blocking note use.
- Local-storage read/write failures SHALL not crash the app.

## 13. Acceptance criteria

- A first-time user can create a note, assign a folder, and refresh the browser without losing it.
- Search filters a note list without changing stored note data.
- A favorite remains favorite after refresh.
- Delete requires confirmation and removes the note permanently.
- JSON export downloads folders and notes.
- Gemini actions require the server and configured key and preserve stale-response safety.
- Google sign-in works when correctly configured and does not alter local notes.
- A direct `file://` launch does not break note UI and clearly explains why external features require the server.

## 14. Success metrics

- Percentage of first-time sessions that create at least one note
- Percentage of notes assigned to a folder
- Daily active local sessions
- Assistant requests per active session
- Percentage of Gemini requests that return usable text
- Export action usage
- Firebase sign-in configuration success rate

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Browser storage is cleared or unavailable | Provide export; handle storage errors in UI |
| API key or Firebase settings are misconfigured | Provide configuration state and actionable errors |
| Gemini receives sensitive note content | State this before use and require explicit action |
| Browser limits or private mode restrict storage | Clearly surface save failures |
| External service outage | Keep local note operations available and show API errors |
| Long note text increases request cost | Enforce a 100 KB request limit |
