const STORAGE_KEY = 'mindgarden.notes.v1';
const FOLDERS_KEY = 'mindgarden.folders.v1';

const defaultFolders = [
  { name: 'Biology', color: 'green' },
  { name: 'Ideas', color: 'blue' },
  { name: 'Reading list', color: 'pink' },
  { name: 'Personal', color: 'purple' }
];

const starterNotes = [
  {
    id: 'photosynthesis',
    title: 'The quiet magic of photosynthesis',
    folder: 'Biology',
    body: 'Plants are little solar-powered kitchens. They take sunlight, water, and carbon dioxide and turn them into glucose — their food — while releasing oxygen as a bonus.\n\nThe two main stages are the light-dependent reactions and the Calvin cycle. The first captures energy from sunlight; the second uses that energy to build sugar.',
    updatedAt: daysAgo(0),
    favorite: true
  },
  {
    id: 'learning-loop',
    title: 'Learning is a loop, not a ladder',
    folder: 'Ideas',
    body: 'The best learning happens in cycles: try something, notice what happens, reflect, and try again. Getting something wrong is information, not a verdict.',
    updatedAt: daysAgo(1),
    favorite: false
  },
  {
    id: 'deep-work',
    title: 'A few thoughts on deep work',
    folder: 'Reading list',
    body: 'Focused time is a skill. Start with one small block, make the next step obvious, and put away the distractions before you begin.',
    updatedAt: daysAgo(3),
    favorite: false
  }
];

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Could not read ${key} from local storage.`, error);
    return fallback;
  }
}

let folders = readStorage(FOLDERS_KEY, defaultFolders);
let notes = readStorage(STORAGE_KEY, null);
if (!Array.isArray(folders) || folders.some(folder => !folder || typeof folder.name !== 'string')) {
  folders = defaultFolders;
}
if (!Array.isArray(notes)) {
  notes = starterNotes;
}
let activeFilter = 'all';
let activeNoteId = notes[0]?.id ?? null;
let query = '';
let toastTimer;
let assistantRequestId = 0;

const elements = {
  folderList: document.getElementById('folder-list'),
  notesList: document.getElementById('notes-list'),
  title: document.getElementById('note-title'),
  body: document.getElementById('note-body'),
  folderSelect: document.getElementById('note-folder'),
  wordCount: document.getElementById('word-count'),
  allCount: document.getElementById('all-count'),
  listHeading: document.getElementById('list-heading'),
  currentFolderLabel: document.getElementById('current-folder-label'),
  noteCountLabel: document.getElementById('note-count-label'),
  listEyebrow: document.getElementById('list-eyebrow'),
  favoriteButton: document.getElementById('favorite-note'),
  deleteButton: document.getElementById('delete-note'),
  editorContent: document.getElementById('editor-content'),
  emptyEditor: document.getElementById('empty-editor'),
  assistantResult: document.getElementById('assistant-result'),
  streakCount: document.getElementById('streak-count'),
  streakCaption: document.getElementById('streak-caption'),
  streakChart: document.getElementById('streak-chart'),
  toast: document.getElementById('toast'),
  search: document.getElementById('search-input')
};

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  } catch (error) {
    console.error('Could not save your notes to local storage.', error);
    showToast('Could not save. Check your browser storage settings.');
  }
}

function activeNote() {
  return notes.find(note => note.id === activeNoteId) || null;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatDate(value) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function wordTotal(text) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function renderFolders() {
  const counts = new Map(folders.map(folder => [folder.name, 0]));
  notes.forEach(note => counts.set(note.folder, (counts.get(note.folder) || 0) + 1));
  elements.folderList.innerHTML = folders.map((folder, index) => `
    <div class="folder-row">
      <button class="folder-item ${activeFilter === `folder:${folder.name}` ? 'active' : ''}" data-folder="${escapeHtml(folder.name)}" type="button">
        <span class="folder-dot ${['', 'blue', 'pink', 'purple'][index % 4]}"></span>
        <span class="folder-name">${escapeHtml(folder.name)}</span><span class="folder-count">${counts.get(folder.name) || 0}</span>
      </button>
      <button class="folder-delete" data-delete-folder="${escapeHtml(folder.name)}" type="button" aria-label="Delete ${escapeHtml(folder.name)} folder" title="Delete folder">×</button>
    </div>`).join('');
  elements.folderSelect.innerHTML = `<option value="">Unsorted</option>${folders.map(folder => `<option value="${escapeHtml(folder.name)}">${escapeHtml(folder.name)}</option>`).join('')}`;
}

function getVisibleNotes() {
  let visible = notes.slice();
  if (activeFilter === 'favorites') visible = visible.filter(note => note.favorite);
  else if (activeFilter === 'recent') visible = visible.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);
  else if (activeFilter.startsWith('folder:')) visible = visible.filter(note => note.folder === activeFilter.slice(7));
  if (query) {
    const searchTerm = query.toLocaleLowerCase();
    visible = visible.filter(note => `${note.title} ${note.body} ${note.folder}`.toLocaleLowerCase().includes(searchTerm));
  }
  return visible.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

function renderNotes() {
  const visible = getVisibleNotes();
  const filterName = activeFilter === 'all' ? 'All notes'
    : activeFilter === 'favorites' ? 'Favorites'
      : activeFilter === 'recent' ? 'Recently edited'
        : activeFilter.slice(7);
  elements.listHeading.innerHTML = `${escapeHtml(filterName)}<span class="heading-dot">.</span>`;
  elements.currentFolderLabel.textContent = filterName;
  elements.noteCountLabel.textContent = `${visible.length} ${visible.length === 1 ? 'note' : 'notes'}`;
  elements.allCount.textContent = notes.length;
  elements.notesList.innerHTML = visible.length ? visible.map(note => `
    <button class="note-card ${note.id === activeNoteId ? 'active' : ''}" data-note-id="${escapeHtml(note.id)}" type="button">
      <div class="note-card-top"><h2>${escapeHtml(note.title || 'Untitled note')}</h2>${note.favorite ? '<span class="note-favorite" aria-label="Favorite">♥</span>' : ''}</div>
      <p class="note-preview">${escapeHtml(note.body || 'A blank page, ready for a new thought.')}</p>
      <div class="note-card-footer"><span>${formatDate(note.updatedAt)}</span><span class="note-tag">${escapeHtml(note.folder || 'Unsorted')}</span></div>
    </button>`).join('') : `<div class="empty-list">${query ? 'No notes match your search.' : 'Nothing here yet.<br>Start with a new note.'}</div>`;
  elements.listEyebrow.textContent = activeFilter === 'favorites' ? 'THE ONES YOU SAVED' : 'YOUR KNOWLEDGE, GROWING';
  renderFolders();
}

function renderEditor() {
  const note = activeNote();
  elements.editorContent.hidden = !note;
  elements.emptyEditor.hidden = Boolean(note);
  if (!note) {
    elements.title.value = '';
    elements.body.value = '';
    elements.wordCount.textContent = '0 words';
    return;
  }
  elements.title.value = note.title;
  elements.body.value = note.body;
  elements.folderSelect.value = note.folder || '';
  elements.wordCount.textContent = `${wordTotal(note.body)} words`;
  elements.favoriteButton.classList.toggle('is-favorite', note.favorite);
  elements.favoriteButton.textContent = note.favorite ? '♥' : '♡';
  elements.favoriteButton.setAttribute('aria-label', note.favorite ? 'Remove from favorites' : 'Add to favorites');
  document.getElementById('edited-label').textContent = formatDate(note.updatedAt);
  elements.assistantResult.hidden = true;
}

function renderStreak() {
  const activityDays = new Set(notes.map(note => new Date(note.updatedAt).toDateString()));
  const today = new Date();
  let streak = 0;
  const cursor = new Date(today);
  if (!activityDays.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (activityDays.has(cursor.toDateString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  elements.streakCount.textContent = streak;
  elements.streakCaption.textContent = streak ? 'You showed up for your ideas.' : 'A little note each day adds up.';
  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const isToday = offset === 0;
    const hasActivity = activityDays.has(date.toDateString());
    days.push(`<div class="chart-day" title="${date.toLocaleDateString()}${hasActivity ? ': note activity' : ''}">
      <span class="chart-bar ${hasActivity ? 'has-activity' : ''} ${isToday && hasActivity ? 'is-today' : ''}" style="height:${hasActivity ? (isToday ? 31 : 23) : 6}px"></span>
      <span class="chart-label ${isToday ? 'is-today' : ''}">${dayLabels[date.getDay()]}</span>
    </div>`);
  }
  elements.streakChart.innerHTML = days.join('');
}

function render() {
  renderNotes();
  renderEditor();
  renderStreak();
}

function selectNote(id) {
  activeNoteId = id;
  render();
}

function createNote() {
  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const note = { id, title: '', folder: '', body: '', updatedAt: new Date().toISOString(), favorite: false };
  notes.unshift(note);
  activeFilter = 'all';
  activeNoteId = note.id;
  save();
  render();
  elements.title.focus();
}

function updateActiveNote(field, value) {
  const note = activeNote();
  if (!note) return;
  note[field] = value;
  note.updatedAt = new Date().toISOString();
  save();
  elements.wordCount.textContent = `${wordTotal(note.body)} words`;
  document.getElementById('edited-label').textContent = 'Just now';
  renderNotes();
  renderStreak();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('visible'), 2600);
}

const assistantActions = {
  enhance: 'Enhance note',
  example: 'Add an example',
  summarize: 'Summarize'
};

async function requestAssistant(action) {
  const note = activeNote();
  if (!note) return;
  const result = elements.assistantResult;
  if (location.protocol === 'file:') {
    const message = document.createElement('p');
    message.textContent = 'The Gemini assistant needs the app server. Run "node server.js" in the project folder, then open http://localhost:3000.';
    result.replaceChildren(message);
    result.hidden = false;
    return;
  }
  const noteId = note.id;
  const requestId = ++assistantRequestId;
  const buttons = ['enhance-note', 'add-example', 'summarize-note'].map(id => document.getElementById(id));
  buttons.forEach(button => { button.disabled = true; });
  result.replaceChildren();
  const loading = document.createElement('p');
  loading.textContent = `${assistantActions[action]} with Gemini...`;
  result.append(loading);
  result.hidden = false;

  try {
    const response = await fetch('/api/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, title: note.title, body: note.body })
    });
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      const serverMessage = responseText.trim().slice(0, 120);
      throw new Error(`The assistant endpoint returned a non-JSON response (HTTP ${response.status}). Run "node server.js" and open http://localhost:3000.${serverMessage ? ` Server said: ${serverMessage}` : ''}`);
    }
    if (!response.ok) throw new Error(data.error || 'The assistant request failed.');
    if (requestId !== assistantRequestId || activeNoteId !== noteId) return;

    const heading = document.createElement('h3');
    heading.textContent = assistantActions[action];
    const answer = document.createElement('p');
    answer.className = 'assistant-answer';
    answer.textContent = data.text;
    const insertButton = document.createElement('button');
    insertButton.className = 'insert-assistant-text';
    insertButton.type = 'button';
    insertButton.dataset.insertAssistantText = '';
    insertButton.dataset.noteId = noteId;
    insertButton.dataset.action = action;
    insertButton.textContent = 'Add to note';
    result.replaceChildren(heading, answer, insertButton);
  } catch (error) {
    if (requestId !== assistantRequestId || activeNoteId !== noteId) return;
    const message = document.createElement('p');
    message.textContent = error.message;
    result.replaceChildren(message);
    console.error('Gemini assistant request failed:', error.message);
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}

document.getElementById('new-note').addEventListener('click', createNote);
document.getElementById('top-new-note').addEventListener('click', createNote);
document.getElementById('empty-new-note').addEventListener('click', createNote);
elements.title.addEventListener('input', event => updateActiveNote('title', event.target.value));
elements.body.addEventListener('input', event => updateActiveNote('body', event.target.value));
elements.folderSelect.addEventListener('change', event => updateActiveNote('folder', event.target.value));
elements.search.addEventListener('input', event => {
  query = event.target.value.trim();
  renderNotes();
});

document.querySelector('.navigation').addEventListener('click', event => {
  const deleteFolderButton = event.target.closest('[data-delete-folder]');
  if (deleteFolderButton) {
    const folderName = deleteFolderButton.dataset.deleteFolder;
    const noteCount = notes.filter(note => note.folder === folderName).length;
    const noteMessage = noteCount
      ? `${noteCount} ${noteCount === 1 ? 'note will' : 'notes will'} be moved to Unsorted.`
      : 'This folder is empty.';
    if (!window.confirm(`Delete the "${folderName}" folder? ${noteMessage}`)) return;
    folders = folders.filter(folder => folder.name !== folderName);
    notes.forEach(note => {
      if (note.folder === folderName) note.folder = '';
    });
    if (activeFilter === `folder:${folderName}`) activeFilter = 'all';
    save();
    render();
    showToast(`Folder deleted${noteCount ? ' and notes moved to Unsorted' : ''}.`);
    return;
  }

  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    activeFilter = filterButton.dataset.filter;
    document.querySelectorAll('.nav-item').forEach(button => button.classList.toggle('active', button === filterButton));
    renderNotes();
  }
  const folderButton = event.target.closest('[data-folder]');
  if (folderButton) {
    activeFilter = `folder:${folderButton.dataset.folder}`;
    document.querySelectorAll('.nav-item').forEach(button => button.classList.remove('active'));
    renderNotes();
  }
});

elements.notesList.addEventListener('click', event => {
  const card = event.target.closest('[data-note-id]');
  if (card) selectNote(card.dataset.noteId);
});

document.getElementById('add-folder').addEventListener('click', () => {
  const name = window.prompt('Name your new folder:');
  if (!name || !name.trim()) return;
  const folderName = name.trim();
  if (folders.some(folder => folder.name.toLocaleLowerCase() === folderName.toLocaleLowerCase())) {
    showToast('That folder already exists.');
    return;
  }
  folders.push({ name: folderName, color: ['green', 'blue', 'pink', 'purple'][folders.length % 4] });
  save();
  renderFolders();
});

elements.favoriteButton.addEventListener('click', () => {
  const note = activeNote();
  if (!note) return;
  note.favorite = !note.favorite;
  save();
  render();
});

elements.deleteButton.addEventListener('click', () => {
  const note = activeNote();
  if (!note) return;
  if (!window.confirm(`Delete "${note.title || 'Untitled note'}"? This cannot be undone.`)) return;
  notes = notes.filter(item => item.id !== note.id);
  activeNoteId = notes[0]?.id ?? null;
  save();
  render();
  showToast('Note deleted.');
});

document.getElementById('enhance-note').addEventListener('click', () => requestAssistant('enhance'));
document.getElementById('add-example').addEventListener('click', () => requestAssistant('example'));
document.getElementById('summarize-note').addEventListener('click', () => requestAssistant('summarize'));
elements.assistantResult.addEventListener('click', event => {
  const button = event.target.closest('[data-insert-assistant-text]');
  if (!button) return;
  const note = notes.find(item => item.id === button.dataset.noteId);
  const answer = elements.assistantResult.querySelector('.assistant-answer');
  if (!note || !answer) return;
  const separator = note.body.trim() ? '\n\n' : '';
  note.body = `${note.body}${separator}${answer.textContent}`;
  elements.body.value = note.body;
  updateActiveNote('body', note.body);
  elements.assistantResult.hidden = true;
  showToast('Added to your note.');
});

document.getElementById('share-note').addEventListener('click', async () => {
  const note = activeNote();
  if (!note) return;
  const text = `${note.title || 'Untitled note'}\n\n${note.body}`;
  try {
    if (navigator.share) await navigator.share({ title: note.title || 'My note', text });
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      showToast('Note copied to clipboard.');
    } else {
      showToast('Sharing is not available in this browser.');
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Could not share this note.', error);
      showToast('Could not share this note.');
    }
  }
});

document.getElementById('export-notes').addEventListener('click', () => {
  const backup = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), folders, notes }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(backup);
  link.download = `vidhya-sarthi-notes-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast('Your notes backup is ready.');
});

document.addEventListener('keydown', event => {
  const command = event.metaKey || event.ctrlKey;
  if (command && event.key.toLowerCase() === 'n') {
    event.preventDefault();
    createNote();
  }
  if (command && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.search.focus();
  }
});

render();
