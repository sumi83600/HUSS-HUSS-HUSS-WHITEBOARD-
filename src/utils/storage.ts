import type {
  FlashcardDeck,
  Lesson,
  SavedQuiz,
  StudyNote,
  UploadedStudyDoc,
  VoiceSettings,
} from '../types';

const DB_NAME = 'huss_whiteboard_db';
const DB_VERSION = 1;

const STORES = {
  lessons: 'lessons',
  decks: 'decks',
  quizzes: 'quizzes',
  notes: 'notes',
  docs: 'docs',
} as const;

const VOICE_KEY = 'huss_wb_voice_settings';
const LANG_KEY = 'huss_wb_lesson_lang';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      Object.values(STORES).forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result || []) as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(`huss_wb_${storeName}`);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }
}

async function putInStore<T extends { id: string }>(storeName: string, item: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = await getAllFromStore<T>(storeName);
    const updated = [item, ...existing.filter((x) => x.id !== item.id)];
    try {
      localStorage.setItem(`huss_wb_${storeName}`, JSON.stringify(updated.slice(0, 30)));
    } catch {
      // Ignore quota exceeded on fallback
    }
  }
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = await getAllFromStore<{ id: string }>(storeName);
    try {
      localStorage.setItem(
        `huss_wb_${storeName}`,
        JSON.stringify(existing.filter((x) => x.id !== id)),
      );
    } catch {
      // Ignore
    }
  }
}

export async function loadLessons(): Promise<Lesson[]> {
  const list = await getAllFromStore<Lesson>(STORES.lessons);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveLesson(lesson: Lesson): Promise<void> {
  await putInStore(STORES.lessons, lesson);
}

export async function removeLesson(id: string): Promise<void> {
  await deleteFromStore(STORES.lessons, id);
}

export async function loadDecks(): Promise<FlashcardDeck[]> {
  const list = await getAllFromStore<FlashcardDeck>(STORES.decks);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveDeck(deck: FlashcardDeck): Promise<void> {
  await putInStore(STORES.decks, deck);
}

export async function removeDeck(id: string): Promise<void> {
  await deleteFromStore(STORES.decks, id);
}

export async function loadQuizzes(): Promise<SavedQuiz[]> {
  const list = await getAllFromStore<SavedQuiz>(STORES.quizzes);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveQuiz(quiz: SavedQuiz): Promise<void> {
  await putInStore(STORES.quizzes, quiz);
}

export async function removeQuiz(id: string): Promise<void> {
  await deleteFromStore(STORES.quizzes, id);
}

export async function loadStudyNotes(): Promise<StudyNote[]> {
  const list = await getAllFromStore<StudyNote>(STORES.notes);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveStudyNote(note: StudyNote): Promise<void> {
  await putInStore(STORES.notes, note);
}

export async function removeStudyNote(id: string): Promise<void> {
  await deleteFromStore(STORES.notes, id);
}

export async function loadUploadedDocs(): Promise<UploadedStudyDoc[]> {
  const list = await getAllFromStore<UploadedStudyDoc>(STORES.docs);
  return list.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));
}

export async function saveUploadedDoc(doc: UploadedStudyDoc): Promise<void> {
  // Store lightweight copy if huge binary to preserve browser space
  const slim: UploadedStudyDoc =
    doc.base64Data && doc.base64Data.length > 3_500_000
      ? { ...doc, base64Data: undefined }
      : doc;
  await putInStore(STORES.docs, slim);
}

export async function removeUploadedDoc(id: string): Promise<void> {
  await deleteFromStore(STORES.docs, id);
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  enabled: true,
  voiceURI: '',
  preferredLang: 'en',
  rate: 0.94,
  pitch: 1.0,
  textOnly: false,
};

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_KEY);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    return { ...DEFAULT_VOICE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

export function loadLessonLanguage(): 'English' | 'Hinglish' {
  try {
    const val = localStorage.getItem(LANG_KEY);
    return val === 'Hinglish' ? 'Hinglish' : 'English';
  } catch {
    return 'English';
  }
}

export function saveLessonLanguage(lang: 'English' | 'Hinglish'): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore
  }
}
