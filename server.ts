import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
const MAX_DOC_BASE64_CHARS = 10_500_000; // ~7.8 MB binary
const MAX_TEXT_CHARS = 45_000;

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_DOC_MIMES = new Set(['application/pdf']);

const aiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface DocPayload {
  name?: string;
  mimeType?: string;
  kind?: 'text' | 'pdf' | 'image';
  textContent?: string;
  base64Data?: string;
}

class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function ensureApiKey(): void {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    throw new ApiError(
      503,
      'MISSING_API_KEY',
      'AI generation is not connected yet. You can still study built-in sketchbook lessons, saved notes, flashcards, and quizzes locally.',
    );
  }
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof ApiError) {
    return { status: err.status, code: err.code, message: err.message };
  }
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const lower = raw.toLowerCase();
  const statusHint = (err as { status?: number })?.status;

  if (statusHint === 429 || lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'Free-tier AI usage limit has been reached for the moment. Please wait a minute and try again, or explore a built-in offline study guide below.',
    };
  }
  if (statusHint === 401 || statusHint === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('invalid api key')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'The AI service key could not be verified. Please check your key in Settings > Secrets, or continue using local offline study tools.',
    };
  }
  if (statusHint === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      message: 'The free tutoring model is temporarily unavailable. Please try again shortly or use a built-in guide.',
    };
  }
  return {
    status: 502,
    code: 'AI_ERROR',
    message: 'Could not reach the AI tutor right now. Please try again in a moment, or continue studying offline.',
  };
}

function buildContentBlocks(prompt: string, doc?: DocPayload): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = [];

  if (doc && typeof doc === 'object') {
    if (doc.kind === 'text' && typeof doc.textContent === 'string' && doc.textContent.trim()) {
      const clipped = doc.textContent.trim().slice(0, MAX_TEXT_CHARS);
      blocks.push({
        type: 'text',
        text: `UPLOADED STUDY MATERIAL (${String(doc.name || 'notes.txt').slice(0, 120)}):\n---\n${clipped}\n---`,
      });
    } else if (doc.kind === 'pdf' && typeof doc.base64Data === 'string' && doc.base64Data.length > 0) {
      if (doc.base64Data.length > MAX_DOC_BASE64_CHARS) {
        throw new ApiError(413, 'FILE_TOO_LARGE', 'This PDF is too large for free-tier study extraction. Try a smaller file or split it into chapters under 7 MB.');
      }
      const mime = ALLOWED_DOC_MIMES.has(String(doc.mimeType || '')) ? String(doc.mimeType) : 'application/pdf';
      blocks.push({
        type: 'document',
        mime_type: mime,
        data: doc.base64Data,
      });
    } else if (doc.kind === 'image' && typeof doc.base64Data === 'string' && doc.base64Data.length > 0) {
      if (doc.base64Data.length > MAX_DOC_BASE64_CHARS) {
        throw new ApiError(413, 'FILE_TOO_LARGE', 'This image is too large. Please upload an image under 7 MB.');
      }
      const mime = String(doc.mimeType || 'image/jpeg');
      if (!ALLOWED_IMAGE_MIMES.has(mime)) {
        throw new ApiError(400, 'UNSUPPORTED_FILE', 'Unsupported image format. Please use PNG, JPEG, or WebP.');
      }
      blocks.push({
        type: 'image',
        mime_type: mime,
        data: doc.base64Data,
      });
    }
  }

  blocks.push({ type: 'text', text: prompt });
  return blocks;
}

async function runInteractionJson(
  systemInstruction: string,
  blocks: Array<Record<string, unknown>>,
  schema: Record<string, unknown>,
  thinkingLevel: 'minimal' | 'low' | 'medium' = 'low',
): Promise<unknown> {
  ensureApiKey();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await aiClient.interactions.create({
        model: MODEL_NAME,
        input: blocks as unknown as Parameters<typeof aiClient.interactions.create>[0]['input'],
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      });

      const rawText = (interaction.output_text || '').trim();
      if (!rawText) {
        throw new ApiError(502, 'EMPTY_RESPONSE', 'The AI tutor returned an empty sheet. Please try again.');
      }
      return JSON.parse(rawText);
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : '').toLowerCase();
      const status = (err as { status?: number })?.status;
      // Only retry once on transient 5xx/network hiccups; never retry 4xx/429
      if (attempt === 0 && (status === 500 || status === 503 || msg.includes('fetch failed') || msg.includes('timeout'))) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function runInteractionText(
  systemInstruction: string,
  blocks: Array<Record<string, unknown>>,
): Promise<string> {
  ensureApiKey();
  const interaction = await aiClient.interactions.create({
    model: MODEL_NAME,
    input: blocks as unknown as Parameters<typeof aiClient.interactions.create>[0]['input'],
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });
  return (interaction.output_text || '').trim();
}

const LESSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    topic: { type: 'string' },
    summary: { type: 'string' },
    objectives: { type: 'array', items: { type: 'string' } },
    keyTerms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          definition: { type: 'string' },
        },
        required: ['term', 'definition'],
      },
    },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          subtitle: { type: 'string' },
          narration: { type: 'string' },
          explanationNotes: { type: 'string' },
          highlightTip: { type: 'string' },
          example: { type: 'string' },
          durationSec: { type: 'number' },
          elements: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kind: {
                  type: 'string',
                  enum: [
                    'heading',
                    'text',
                    'formula',
                    'rect',
                    'circle',
                    'ellipse',
                    'diamond',
                    'line',
                    'arrow',
                    'curve',
                    'highlight',
                    'underline',
                    'check',
                    'icon',
                  ],
                },
                x: { type: 'number' },
                y: { type: 'number' },
                x2: { type: 'number' },
                y2: { type: 'number' },
                cx: { type: 'number' },
                cy: { type: 'number' },
                w: { type: 'number' },
                h: { type: 'number' },
                r: { type: 'number' },
                label: { type: 'string' },
                color: {
                  type: 'string',
                  enum: ['pencil', 'violet', 'blue', 'peach', 'sage', 'amber', 'rose'],
                },
                fill: { type: 'boolean' },
                dashed: { type: 'boolean' },
                size: { type: 'string', enum: ['sm', 'md', 'lg'] },
                icon: {
                  type: 'string',
                  enum: ['sun', 'leaf', 'heart', 'bulb', 'star', 'atom', 'bolt', 'book', 'drop', 'clock', 'globe', 'code'],
                },
                stepOrder: { type: 'number' },
              },
              required: ['kind', 'x', 'y', 'stepOrder'],
            },
          },
        },
        required: ['id', 'title', 'narration', 'explanationNotes', 'durationSec', 'elements'],
      },
    },
  },
  required: ['title', 'topic', 'summary', 'objectives', 'keyTerms', 'scenes'],
};

const FLASHCARD_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    cards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          front: { type: 'string' },
          back: { type: 'string' },
          concept: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['front', 'back', 'concept', 'explanation'],
      },
    },
  },
  required: ['title', 'cards'],
};

const QUIZ_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['mcq', 'truefalse', 'short'] },
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctAnswer: { type: 'string' },
          explanation: { type: 'string' },
          topicTag: { type: 'string' },
        },
        required: ['type', 'question', 'correctAnswer', 'explanation', 'topicTag'],
      },
    },
  },
  required: ['title', 'questions'],
};

const DOC_ACTION_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    heading: { type: 'string' },
    summary: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'string' },
          keyPoints: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'content', 'keyPoints'],
      },
    },
    chapters: { type: 'array', items: { type: 'string' } },
  },
  required: ['heading', 'summary', 'sections'],
};

function sanitizeLessonData(data: Record<string, unknown>, fallbackTopic: string, docName?: string) {
  const scenesRaw = Array.isArray(data.scenes) ? data.scenes : [];
  const allowedColors = new Set(['pencil', 'violet', 'blue', 'peach', 'sage', 'amber', 'rose']);
  const allowedKinds = new Set([
    'heading', 'text', 'formula', 'rect', 'circle', 'ellipse',
    'diamond', 'line', 'arrow', 'curve', 'highlight', 'underline', 'check', 'icon',
  ]);
  const allowedIcons = new Set([
    'sun', 'leaf', 'heart', 'bulb', 'star', 'atom', 'bolt', 'book', 'drop', 'clock', 'globe', 'code',
  ]);

  const clamp = (val: unknown, min: number, max: number, def: number) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return def;
    return Math.min(max, Math.max(min, Math.round(num)));
  };

  const scenes = scenesRaw.slice(0, 8).map((s: Record<string, unknown>, idx: number) => {
    const elsRaw = Array.isArray(s?.elements) ? s.elements : [];
    const elements = elsRaw
      .filter((e: unknown): e is Record<string, unknown> => Boolean(e) && typeof e === 'object' && allowedKinds.has(String((e as Record<string, unknown>).kind)))
      .slice(0, 22)
      .map((e: Record<string, unknown>, eIdx: number) => ({
        kind: String(e.kind),
        x: clamp(e.x, 30, 970, 500),
        y: clamp(e.y, 30, 550, 280),
        ...(e.x2 !== undefined ? { x2: clamp(e.x2, 30, 970, 620) } : {}),
        ...(e.y2 !== undefined ? { y2: clamp(e.y2, 30, 550, 280) } : {}),
        ...(e.cx !== undefined ? { cx: clamp(e.cx, 20, 980, 500) } : {}),
        ...(e.cy !== undefined ? { cy: clamp(e.cy, 20, 560, 240) } : {}),
        ...(e.w !== undefined ? { w: clamp(e.w, 30, 860, 160) } : {}),
        ...(e.h !== undefined ? { h: clamp(e.h, 20, 320, 70) } : {}),
        ...(e.r !== undefined ? { r: clamp(e.r, 16, 150, 44) } : {}),
        ...(typeof e.label === 'string' && e.label.trim() ? { label: e.label.trim().slice(0, 110) } : {}),
        color: allowedColors.has(String(e.color)) ? String(e.color) : 'pencil',
        ...(typeof e.fill === 'boolean' ? { fill: e.fill } : {}),
        ...(typeof e.dashed === 'boolean' ? { dashed: e.dashed } : {}),
        ...(e.size === 'sm' || e.size === 'md' || e.size === 'lg' ? { size: e.size } : {}),
        ...(allowedIcons.has(String(e.icon)) ? { icon: String(e.icon) } : {}),
        stepOrder: clamp(e.stepOrder, 1, 30, eIdx + 1),
      }))
      .sort((a, b) => a.stepOrder - b.stepOrder);

    return {
      id: typeof s?.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 40) : `scene-${idx + 1}`,
      title: typeof s?.title === 'string' && s.title.trim() ? s.title.trim().slice(0, 90) : `Part ${idx + 1}`,
      subtitle: typeof s?.subtitle === 'string' ? s.subtitle.trim().slice(0, 120) : '',
      narration: typeof s?.narration === 'string' && s.narration.trim()
        ? s.narration.trim()
        : 'Let us look closely at this drawing together step by step.',
      explanationNotes: typeof s?.explanationNotes === 'string' && s.explanationNotes.trim()
        ? s.explanationNotes.trim()
        : 'Follow each sketched step on the paper board above.',
      highlightTip: typeof s?.highlightTip === 'string' ? s.highlightTip.trim().slice(0, 220) : undefined,
      example: typeof s?.example === 'string' ? s.example.trim().slice(0, 280) : undefined,
      durationSec: clamp(s?.durationSec, 8, 90, 22),
      elements,
    };
  });

  return {
    id: `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : fallbackTopic,
    topic: typeof data.topic === 'string' && data.topic.trim() ? data.topic.trim() : fallbackTopic,
    summary: typeof data.summary === 'string' ? data.summary.trim() : '',
    objectives: Array.isArray(data.objectives) ? data.objectives.map(String).slice(0, 5) : [],
    keyTerms: Array.isArray(data.keyTerms)
      ? data.keyTerms
          .filter((k: unknown): k is { term: string; definition: string } => Boolean(k) && typeof k === 'object')
          .map((k) => ({ term: String(k.term || ''), definition: String(k.definition || '') }))
          .filter((k) => k.term.trim())
          .slice(0, 8)
      : [],
    scenes,
    source: 'ai' as const,
    createdAt: Date.now(),
    lastSceneIndex: 0,
    ...(docName ? { sourceDocName: docName } : {}),
  };
}

const app = express();
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
  });
});

app.post('/api/lesson/generate', async (req: Request, res: Response) => {
  try {
    const topic = String(req.body?.topic || '').trim().slice(0, 300);
    const language = String(req.body?.language || 'English').trim().slice(0, 40);
    const chapterFocus = String(req.body?.chapterFocus || '').trim().slice(0, 200);
    const doc = req.body?.doc as DocPayload | undefined;

    if (!topic && !doc) {
      res.status(400).json({ error: 'Please enter a topic or upload your study notes first.' });
      return;
    }

    const systemInstruction = `You are a calm, warm, patient human teacher sitting beside a beginner student, drawing clear artistic diagrams on a cream paper whiteboard (coordinate canvas width 1000, height 580).
CRITICAL DRAWING RULES:
1. Every scene MUST be a genuine, clear, well-spaced diagram — NOT a wall of text and NOT overlapping shapes.
2. Coordinate system: x goes from 0 (left) to 1000 (right), y goes from 0 (top) to 580 (bottom). Keep safe margins: x between 70 and 930, y between 55 and 530.
3. For rect(x,y,w,h), (x,y) is the CENTER of the rectangle! Keep labels concise (1-4 words inside shapes, max 36 chars for text lines).
4. For circle(x,y,r) and diamond(x,y,r), (x,y) is the CENTER. Use generous spacing (at least 150px horizontally between circle centers or box width + 50px).
5. Put a scene heading at (x: 500, y: 68, kind: "heading", size: "lg") with a soft underline beneath it (x: 340, y: 90, x2: 660, y2: 90, kind: "underline").
6. Connect related shapes with arrows or curves whose start/end coordinates sit cleanly near shape edges (never slicing through text labels).
7. Use 7 to 14 drawing elements per scene with ascending stepOrder (1, 2, 3...) matching the order a teacher sketches while talking.
8. Include a variety of visual layouts across scenes: concept introduction, structure/anatomy diagram (tree, cycle, flow, comparison columns, timeline), step-by-step worked example, visual process/arrows, and summary checklist with "check" elements!
9. Colors: pencil (dark graphite lines), violet, blue, peach, sage, amber, rose. Set fill: true sparingly for soft watercolor shading inside shapes.
10. Voice narration (narration field): Write 3 to 4 warm, friendly, natural spoken sentences like a kind tutor speaking aloud. Avoid markdown symbols, asterisks, brackets, emojis, or robotic phrasing. Spell out math naturally (e.g., "V equals I times R").
11. Explanation notes (explanationNotes): Clean, readable study notes for the paper margin below the canvas (no markdown hashes or double-asterisks).
12. Language: Respond in ${language === 'Hinglish' ? 'friendly simple Hinglish (easy Hindi written in English letters mixed with simple English technical terms)' : 'clear simple English'}.
13. Create exactly 5 progressive scenes (or 6 if rich topic): Introduction, Core Visual Structure, How It Works (Step-by-Step), Real-World Example, Summary & Key Takeaways.`;

    const promptText = doc
      ? `Based on the uploaded study material${chapterFocus ? ` focusing specifically on "${chapterFocus}"` : ''}${topic ? ` and the learner's request: "${topic}"` : ''}, teach this as an animated 5-scene hand-drawn whiteboard lesson. If the file is unreadable or blank, do not invent unrelated content — state clearly in the lesson summary what was readable.`
      : `Teach the academic topic "${topic}" as an animated 5-scene hand-drawn whiteboard lesson suitable for a complete beginner. Make every diagram accurate, clear, visually balanced, and easy to remember.`;

    const blocks = buildContentBlocks(promptText, doc);
    const raw = (await runInteractionJson(systemInstruction, blocks, LESSON_SCHEMA, 'low')) as Record<string, unknown>;
    const lesson = sanitizeLessonData(raw, topic || String(doc?.name || 'Study Lesson'), doc?.name);

    res.json({ lesson });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
  }
});

app.post('/api/lesson/ask', async (req: Request, res: Response) => {
  try {
    const question = String(req.body?.question || '').trim().slice(0, 800);
    const lessonTitle = String(req.body?.lessonTitle || '').trim().slice(0, 200);
    const sceneTitle = String(req.body?.sceneTitle || '').trim().slice(0, 200);
    const sceneNotes = String(req.body?.sceneNotes || '').trim().slice(0, 2000);
    const sceneLabels = Array.isArray(req.body?.sceneLabels)
      ? req.body.sceneLabels.map(String).slice(0, 30).join(', ')
      : '';

    if (!question) {
      res.status(400).json({ error: 'Please type a question first.' });
      return;
    }

    const systemInstruction = `You are a friendly, calm, patient personal teacher sitting next to a student during a paused whiteboard lesson.
Respond warmly and clearly in 3 to 6 concise sentences (use easy Hinglish if the student asks for Hinglish).
Never use markdown symbols like **, ##, or backticks. Use plain readable prose and simple line breaks if listing steps.
Stay grounded in the current whiteboard scene and diagram labels so the student can seamlessly resume their lesson.`;

    const promptText = `Lesson: ${lessonTitle}
Current scene: ${sceneTitle}
Labels drawn on the whiteboard: ${sceneLabels || 'General concept sketch'}
Current scene notes: ${sceneNotes}

Student's question: ${question}`;

    const answer = await runInteractionText(systemInstruction, [{ type: 'text', text: promptText }]);
    res.json({ answer: answer || 'Let us look at this step again slowly. Try asking which specific part feels confusing.' });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
  }
});

app.post('/api/flashcards/generate', async (req: Request, res: Response) => {
  try {
    const topic = String(req.body?.topic || '').trim().slice(0, 300);
    const contextNotes = String(req.body?.contextNotes || '').trim().slice(0, 8000);
    const count = Math.min(12, Math.max(4, Number(req.body?.count) || 8));
    const doc = req.body?.doc as DocPayload | undefined;

    if (!topic && !contextNotes && !doc) {
      res.status(400).json({ error: 'Provide a topic, lesson, or uploaded notes to create flashcards.' });
      return;
    }

    const systemInstruction = `You are an expert study coach crafting handmade paper flashcards for beginners.
Create exactly ${count} clear, memorable flashcards.
Each card must have:
- front: A clear, concise question or prompt (1 sentence).
- back: A direct, accurate answer (1–2 sentences).
- concept: Short 1–3 word concept name.
- explanation: A gentle everyday analogy or short extra clue (1–2 sentences).
Avoid markdown formatting characters (no ** or ##).`;

    const promptText = `Create ${count} study flashcards for: ${topic || String(doc?.name || 'Uploaded Notes')}.${contextNotes ? `\nLesson notes for accuracy:\n${contextNotes}` : ''}`;
    const blocks = buildContentBlocks(promptText, doc);
    const raw = (await runInteractionJson(systemInstruction, blocks, FLASHCARD_SCHEMA, 'low')) as Record<string, unknown>;

    const cardsRaw = Array.isArray(raw.cards) ? raw.cards : [];
    const deck = {
      id: `deck-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `${topic || 'Study'} Flashcards`,
      topic: topic || String(doc?.name || 'Uploaded Notes'),
      createdAt: Date.now(),
      source: 'ai' as const,
      cards: cardsRaw.slice(0, 12).map((c: Record<string, unknown>, i: number) => ({
        id: `card-${Date.now()}-${i}`,
        front: String(c?.front || '').trim(),
        back: String(c?.back || '').trim(),
        concept: String(c?.concept || 'Key Idea').trim(),
        explanation: String(c?.explanation || '').trim(),
        status: 'new' as const,
      })).filter((c) => c.front && c.back),
    };

    res.json({ deck });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
  }
});

app.post('/api/quiz/generate', async (req: Request, res: Response) => {
  try {
    const topic = String(req.body?.topic || '').trim().slice(0, 300);
    const difficulty = (['easy', 'medium', 'difficult'].includes(String(req.body?.difficulty))
      ? String(req.body.difficulty)
      : 'easy') as 'easy' | 'medium' | 'difficult';
    const contextNotes = String(req.body?.contextNotes || '').trim().slice(0, 8000);
    const count = Math.min(10, Math.max(3, Number(req.body?.count) || 6));
    const doc = req.body?.doc as DocPayload | undefined;

    if (!topic && !contextNotes && !doc) {
      res.status(400).json({ error: 'Provide a topic, lesson, or uploaded notes to create a quiz.' });
      return;
    }

    const systemInstruction = `You are a thoughtful teacher creating a paper quiz worksheet for a student.
Create exactly ${count} questions at ${difficulty} difficulty.
Mix question types: include multiple choice ("mcq" with 4 clear options in options array), true/false ("truefalse" with options ["True", "False"]), and 1–2 short answer ("short" with concise expected correctAnswer).
For every question include:
- correctAnswer: Exact match to one of the options for mcq/truefalse, or a brief clear model answer for short.
- explanation: Friendly 1–2 sentence explanation of why that answer is right.
- topicTag: Short sub-topic name (2–4 words) so weak areas can be identified and re-taught.
Never use markdown symbols (** or ##).`;

    const promptText = `Create a ${difficulty} ${count}-question quiz for: ${topic || String(doc?.name || 'Uploaded Notes')}.${contextNotes ? `\nLesson notes for accuracy:\n${contextNotes}` : ''}`;
    const blocks = buildContentBlocks(promptText, doc);
    const raw = (await runInteractionJson(systemInstruction, blocks, QUIZ_SCHEMA, 'low')) as Record<string, unknown>;

    const questionsRaw = Array.isArray(raw.questions) ? raw.questions : [];
    const quiz = {
      id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `${topic || 'Study'} Worksheet`,
      topic: topic || String(doc?.name || 'Uploaded Notes'),
      difficulty,
      createdAt: Date.now(),
      source: 'ai' as const,
      questions: questionsRaw.slice(0, 10).map((q: Record<string, unknown>, i: number) => {
        const type = q?.type === 'truefalse' || q?.type === 'short' ? q.type : 'mcq';
        return {
          id: `q-${Date.now()}-${i}`,
          type,
          question: String(q?.question || '').trim(),
          options: type === 'truefalse'
            ? ['True', 'False']
            : type === 'mcq' && Array.isArray(q?.options)
              ? q.options.map(String).slice(0, 4)
              : undefined,
          correctAnswer: String(q?.correctAnswer || '').trim(),
          explanation: String(q?.explanation || '').trim(),
          topicTag: String(q?.topicTag || topic || 'Core Concept').trim(),
        };
      }).filter((q) => q.question && q.correctAnswer),
    };

    res.json({ quiz });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
  }
});

app.post('/api/doc/action', async (req: Request, res: Response) => {
  try {
    const action = String(req.body?.action || 'explain').trim();
    const focusTopic = String(req.body?.focusTopic || '').trim().slice(0, 200);
    const doc = req.body?.doc as DocPayload | undefined;

    if (!doc) {
      res.status(400).json({ error: 'Please upload a readable file first.' });
      return;
    }

    const actionGuides: Record<string, string> = {
      explain: 'Explain the entire uploaded document clearly for a beginner, broken into logical study sections.',
      topic: `Explain specifically the topic "${focusTopic || 'main concept'}" found in the uploaded document using plain language and a simple example.`,
      summarize: 'Create a crisp exam-ready summary of this document highlighting key definitions, formulas, dates, or principles likely to appear on tests.',
      words: 'Identify the most difficult or technical words in this document and explain each in simple everyday language with a short example.',
      revision: 'Create structured revision notes organized into clean sections with short bullet-style memory points.',
      chapters: 'List the chapters, major sections, or distinct topics found in this document in the `chapters` array, and give a short overview of each in `sections`.',
    };

    const taskInstruction = actionGuides[action] || actionGuides.explain;
    const systemInstruction = `You are a patient teacher reading a student's uploaded study notes.
Accurately read ONLY what is inside the uploaded material. If the document is blurry, scanned without readable text, or mostly empty, say so clearly and honestly in the summary.
Avoid markdown formatting (** or ##) inside strings. Keep explanations warm, structured, and easy to study from.`;

    const blocks = buildContentBlocks(taskInstruction, doc);
    const raw = (await runInteractionJson(systemInstruction, blocks, DOC_ACTION_SCHEMA, 'low')) as Record<string, unknown>;

    res.json({
      result: {
        heading: typeof raw.heading === 'string' ? raw.heading : 'Study Guide from Your Notes',
        summary: typeof raw.summary === 'string' ? raw.summary : '',
        sections: Array.isArray(raw.sections) ? raw.sections.slice(0, 10) : [],
        chapters: Array.isArray(raw.chapters) ? raw.chapters.map(String).slice(0, 15) : [],
      },
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
  }
});

// Mount Vite in development, static dist in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HUSS HUSS HUSS WHITEBOARD running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
