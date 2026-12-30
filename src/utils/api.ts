import type {
  FlashcardDeck,
  Lesson,
  QuizDifficulty,
  SavedQuiz,
  UploadedStudyDoc,
} from '../types';

export interface DocStudyResult {
  heading: string;
  summary: string;
  sections: { title: string; content: string; keyPoints: string[] }[];
  chapters?: string[];
}

export class ClientApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ClientApiError(
      0,
      'You appear to be offline or the server is restarting. Built-in lessons and saved notebook items remain available.',
      'NETWORK_ERROR',
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    throw new ClientApiError(
      response.status,
      String(payload.error || 'Could not complete your request right now. Please try again.'),
      payload.code ? String(payload.code) : undefined,
    );
  }

  return payload as T;
}

function slimDoc(doc?: UploadedStudyDoc) {
  if (!doc) return undefined;
  return {
    name: doc.name,
    mimeType: doc.mimeType,
    kind: doc.kind,
    textContent: doc.textContent,
    base64Data: doc.base64Data,
  };
}

export async function generateLessonApi(params: {
  topic: string;
  language?: 'English' | 'Hinglish';
  chapterFocus?: string;
  doc?: UploadedStudyDoc;
}): Promise<Lesson> {
  const data = await postJson<{ lesson: Lesson }>('/api/lesson/generate', {
    topic: params.topic,
    language: params.language || 'English',
    chapterFocus: params.chapterFocus,
    doc: slimDoc(params.doc),
  });
  return data.lesson;
}

export async function askLessonQuestionApi(params: {
  question: string;
  lessonTitle: string;
  sceneTitle: string;
  sceneNotes: string;
  sceneLabels: string[];
}): Promise<string> {
  const data = await postJson<{ answer: string }>('/api/lesson/ask', params);
  return data.answer;
}

export async function generateFlashcardsApi(params: {
  topic: string;
  contextNotes?: string;
  count?: number;
  doc?: UploadedStudyDoc;
}): Promise<FlashcardDeck> {
  const data = await postJson<{ deck: FlashcardDeck }>('/api/flashcards/generate', {
    topic: params.topic,
    contextNotes: params.contextNotes,
    count: params.count || 8,
    doc: slimDoc(params.doc),
  });
  return data.deck;
}

export async function generateQuizApi(params: {
  topic: string;
  difficulty: QuizDifficulty;
  contextNotes?: string;
  count?: number;
  doc?: UploadedStudyDoc;
}): Promise<SavedQuiz> {
  const data = await postJson<{ quiz: SavedQuiz }>('/api/quiz/generate', {
    topic: params.topic,
    difficulty: params.difficulty,
    contextNotes: params.contextNotes,
    count: params.count || 6,
    doc: slimDoc(params.doc),
  });
  return data.quiz;
}

export async function runDocActionApi(params: {
  action: 'explain' | 'topic' | 'summarize' | 'words' | 'revision' | 'chapters';
  focusTopic?: string;
  doc: UploadedStudyDoc;
}): Promise<DocStudyResult> {
  const data = await postJson<{ result: DocStudyResult }>('/api/doc/action', {
    action: params.action,
    focusTopic: params.focusTopic,
    doc: slimDoc(params.doc),
  });
  return data.result;
}
