import { useState, useRef } from 'react';
import { Mic, MicOff, Paperclip, ArrowRight, Loader2, BookOpen } from 'lucide-react';
import type { Lesson } from '../types';

interface HomeViewProps {
  recentLessons: Lesson[];
  starterLessons: Lesson[];
  lessonLanguage: 'English' | 'Hinglish';
  isGenerating: boolean;
  generationError: string | null;
  onLanguageChange: (lang: 'English' | 'Hinglish') => void;
  onStartLesson: (topic: string) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onNavigate: (view: 'upload' | 'flashcards' | 'quiz' | 'notebook') => void;
  onDismissError: () => void;
}

const ACTION_CARDS = [
  {
    key: 'lesson' as const,
    title: 'Start Lesson',
    subtitle: 'Draw and explain any topic step by step',
    img: '/src/assets/images/action_start_lesson_1798541549576.jpg',
    fallbackBg: 'from-[#efeaf7] to-[#e3eff7]',
  },
  {
    key: 'upload' as const,
    title: 'Upload Notes',
    subtitle: 'Learn from your PDF, DOCX, or photos',
    img: '/src/assets/images/action_upload_notes_1798541550535.jpg',
    fallbackBg: 'from-[#f9e8df] to-[#e3eff7]',
  },
  {
    key: 'flashcards' as const,
    title: 'Flash Cards',
    subtitle: 'Flip handmade paper study cards',
    img: '/src/assets/images/action_flashcards_1798541550546.jpg',
    fallbackBg: 'from-[#ebe5f5] to-[#e4f0e5]',
  },
  {
    key: 'quiz' as const,
    title: 'Quiz Time',
    subtitle: 'Check what stuck on a paper worksheet',
    img: '/src/assets/images/action_quiz_time_1798541550973.jpg',
    fallbackBg: 'from-[#e4f0e5] to-[#f9e8df]',
  },
];

const QUICK_TOPICS = [
  'Binary Search Trees',
  'Photosynthesis',
  'Human Heart',
  "Ohm's Law",
  'Python Loops',
  'Gravity',
];

function formatRelativeDate(ts: number): string {
  const diffDays = Math.floor((Date.now() - ts) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

export default function HomeView({
  recentLessons,
  starterLessons,
  lessonLanguage,
  isGenerating,
  generationError,
  onLanguageChange,
  onStartLesson,
  onOpenLesson,
  onNavigate,
  onDismissError,
}: HomeViewProps) {
  const [topic, setTopic] = useState('');
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topic.trim();
    if (!cleaned) {
      inputRef.current?.focus();
      return;
    }
    onStartLesson(cleaned);
  };

  const handleToggleMic = () => {
    setMicNote(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; maxAlternatives: number; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; maxAlternatives: number; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicNote('Voice typing is not supported in this browser. You can type your topic directly.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = lessonLanguage === 'Hinglish' ? 'en-IN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setTopic((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setMicNote('Could not hear your microphone clearly. Please check browser mic permissions or type below.');
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setMicNote('Microphone could not start. Please type your topic instead.');
      setListening(false);
    }
  };

  const displayLessons = recentLessons.length > 0 ? recentLessons.slice(0, 5) : starterLessons;

  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-8 pb-20 sm:px-6">
      {/* Artistic Paper Hero */}
      <section className="paper-sheet relative overflow-hidden px-6 pt-12 pb-14 sm:px-12 sm:pt-16 sm:pb-24">
        {/* Blended watercolor sketchbook background doodles */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] opacity-90"
          aria-hidden="true"
        >
          <img
            src="/src/assets/images/hero_sketchbook_desk_1798541549066.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-bottom mix-blend-multiply"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[740px] text-center">
          <h1
            className="font-hand text-[clamp(2.8rem,5.4vw,4.35rem)] font-bold leading-[1.06] tracking-tight text-[#2e2a25]"
            style={{ textWrap: 'balance' }}
          >
            What would you like to{' '}
            <span className="sketch-underline text-[#5b4b7d]">learn today?</span>
          </h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-[#5c554c]">
            Let&apos;s explore something new together.
          </p>

          {/* Hand-drawn paper search bar */}
          <form onSubmit={handleSubmit} className="mt-8">
            <div className="sketch-input flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#6b6358] transition-colors hover:bg-[#f2ebdc] hover:text-[#2e2a25]"
                  title="Upload your notes"
                  aria-label="Upload your notes"
                >
                  <Paperclip className="h-4.5 w-4.5" />
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Write a topic, ask a question, or upload your notes..."
                  disabled={isGenerating}
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-[15.5px] text-[#2e2a25] placeholder:text-[#8e8477] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    listening
                      ? 'bg-[#f7e4e8] text-[#994959]'
                      : 'text-[#6b6358] hover:bg-[#f2ebdc] hover:text-[#2e2a25]'
                  }`}
                  title={listening ? 'Stop listening' : 'Speak your topic'}
                  aria-label={listening ? 'Stop listening' : 'Speak your topic'}
                >
                  {listening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="hand-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-6 py-3 text-sm font-medium whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sketching...</span>
                  </>
                ) : (
                  <>
                    <span>Start Learning</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Subtle language preference & quick topic links */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#6d655b]">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#f2ebdc]/85 p-0.5">
              <button
                type="button"
                onClick={() => onLanguageChange('English')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  lessonLanguage === 'English'
                    ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                    : 'text-[#6d655b] hover:text-[#2e2a25]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('Hinglish')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  lessonLanguage === 'Hinglish'
                    ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                    : 'text-[#6d655b] hover:text-[#2e2a25]'
                }`}
              >
                Hinglish
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span>Try:</span>
              {QUICK_TOPICS.slice(0, 4).map((qt) => (
                <button
                  key={qt}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    setTopic(qt);
                    onStartLesson(qt);
                  }}
                  className="underline decoration-[#c8b8dc] underline-offset-4 transition-colors hover:text-[#5b4b7d] hover:decoration-[#625085] disabled:opacity-50"
                >
                  {qt}
                </button>
              ))}
            </div>
          </div>

          {micNote && (
            <p className="mt-3 text-xs text-[#8f6824]">{micNote}</p>
          )}

          {generationError && (
            <div className="mx-auto mt-5 max-w-[600px] rounded-2xl border border-[#e3d2b0] bg-[#fbf3df] px-5 py-3.5 text-left text-sm text-[#6b4f1b]">
              <p className="leading-relaxed">{generationError}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenLesson(starterLessons[0])}
                  className="text-xs font-semibold text-[#4a3a6b] underline underline-offset-4"
                >
                  Try built-in Binary Search Trees lesson
                </button>
                <button
                  type="button"
                  onClick={onDismissError}
                  className="text-xs text-[#787066] hover:text-[#2e2a25]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Four Illustrated Learning Actions */}
      <section className="mt-12" aria-label="Learning tools">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ACTION_CARDS.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                if (card.key === 'lesson') {
                  if (topic.trim()) {
                    onStartLesson(topic.trim());
                  } else {
                    inputRef.current?.focus();
                  }
                } else {
                  onNavigate(card.key);
                }
              }}
              className="paper-sheet group flex flex-col overflow-hidden p-5 text-left transition-transform duration-150 hover:-translate-y-1"
            >
              <div
                className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-gradient-to-br ${card.fallbackBg}`}
              >
                <img
                  src={card.img}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
              <h2 className="font-hand mt-4 text-[1.85rem] font-bold leading-none text-[#2e2a25]">
                {card.title}
              </h2>
              <p className="mt-1.5 text-sm leading-snug text-[#6b6358]">
                {card.subtitle}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Lessons — Styled like quiet notebook entries */}
      <section className="mt-14">
        <div className="flex items-end justify-between gap-4 border-b border-[#dfd6c5] pb-3">
          <div>
            <h2 className="font-hand text-3xl font-bold leading-none text-[#2e2a25]">
              {recentLessons.length > 0 ? 'Recent Lessons' : 'Starter Notebook Lessons'}
            </h2>
            <p className="mt-1 text-sm text-[#6b6358]">
              {recentLessons.length > 0
                ? 'Pick up right where you left off in your sketchbook.'
                : 'Open an illustrated guide right away to watch the pencil teacher in action.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notebook')}
            className="shrink-0 whitespace-nowrap text-sm font-medium text-[#5b4b7d] underline decoration-[#c8b8dc] underline-offset-4 hover:text-[#433561]"
          >
            View all notes
          </button>
        </div>

        <div className="divide-y divide-[#e6ddd0]">
          {displayLessons.map((lesson, idx) => (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onOpenLesson(lesson)}
              className="notebook-row flex w-full items-center justify-between gap-4 px-2 py-4 text-left sm:px-3"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="font-hand w-7 shrink-0 text-2xl font-bold text-[#9a8e7c] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-[16px] font-semibold text-[#2e2a25]">
                    {lesson.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[#787066]">
                    {lesson.scenes.length} drawn scenes
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {lesson.source === 'offline-guide' ? 'Built-in guide' : formatRelativeDate(lesson.createdAt)}
                    {lesson.lastSceneIndex && lesson.lastSceneIndex > 0 ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        Resume at scene {lesson.lastSceneIndex + 1}
                      </>
                    ) : null}
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#5b4b7d] whitespace-nowrap">
                <BookOpen className="h-4 w-4" />
                <span className="hidden sm:inline">Open</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
