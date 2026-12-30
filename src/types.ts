export type InkColor =
  | 'pencil'
  | 'violet'
  | 'blue'
  | 'peach'
  | 'sage'
  | 'amber'
  | 'rose';

export type DrawElementKind =
  | 'heading'
  | 'text'
  | 'formula'
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'diamond'
  | 'line'
  | 'arrow'
  | 'curve'
  | 'highlight'
  | 'underline'
  | 'check'
  | 'icon';

export type SketchIconName =
  | 'sun'
  | 'leaf'
  | 'heart'
  | 'bulb'
  | 'star'
  | 'atom'
  | 'bolt'
  | 'book'
  | 'drop'
  | 'clock'
  | 'globe'
  | 'code';

export interface DrawElement {
  kind: DrawElementKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  cx?: number;
  cy?: number;
  w?: number;
  h?: number;
  r?: number;
  label?: string;
  color?: InkColor;
  fill?: boolean;
  dashed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: SketchIconName;
  stepOrder: number;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface LessonScene {
  id: string;
  title: string;
  subtitle?: string;
  narration: string;
  explanationNotes: string;
  highlightTip?: string;
  example?: string;
  durationSec: number;
  elements: DrawElement[];
}

export interface Lesson {
  id: string;
  title: string;
  topic: string;
  summary: string;
  objectives: string[];
  keyTerms: KeyTerm[];
  scenes: LessonScene[];
  source: 'ai' | 'offline-guide';
  createdAt: number;
  lastSceneIndex?: number;
  sourceDocName?: string;
  notice?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  concept: string;
  explanation: string;
  status: 'new' | 'known' | 'revise';
}

export interface FlashcardDeck {
  id: string;
  title: string;
  topic: string;
  cards: Flashcard[];
  createdAt: number;
  source: 'ai' | 'offline-guide';
  notice?: string;
}

export type QuizQuestionType = 'mcq' | 'truefalse' | 'short';
export type QuizDifficulty = 'easy' | 'medium' | 'difficult';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  topicTag: string;
}

export interface QuizResultAttempt {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
}

export interface SavedQuiz {
  id: string;
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  questions: QuizQuestion[];
  attempts?: QuizResultAttempt[];
  score?: number;
  completedAt?: number;
  weakTopics?: string[];
  createdAt: number;
  source: 'ai' | 'offline-guide';
  notice?: string;
}

export interface UploadedStudyDoc {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'text' | 'pdf' | 'image';
  textContent?: string;
  base64Data?: string;
  extractedPreview: string;
  chapters?: string[];
  uploadedAt: number;
}

export interface StudyNote {
  id: string;
  lessonId?: string;
  title: string;
  content: string;
  createdAt: number;
}

export interface TutorMessage {
  id: string;
  role: 'student' | 'teacher';
  text: string;
  sceneTitle?: string;
  createdAt: number;
}

export interface VoiceSettings {
  enabled: boolean;
  voiceURI: string;
  preferredLang: 'en' | 'hi' | 'auto';
  rate: number;
  pitch: number;
  textOnly: boolean;
}

export type AppView = 'home' | 'lesson' | 'upload' | 'flashcards' | 'quiz' | 'notebook';
