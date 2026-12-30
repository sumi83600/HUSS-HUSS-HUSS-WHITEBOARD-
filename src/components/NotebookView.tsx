import { useState } from 'react';
import { BookOpen, Layers, CheckSquare, StickyNote, Trash2 } from 'lucide-react';
import type { FlashcardDeck, Lesson, SavedQuiz, StudyNote } from '../types';

interface NotebookViewProps {
  lessons: Lesson[];
  decks: FlashcardDeck[];
  quizzes: SavedQuiz[];
  notes: StudyNote[];
  onOpenLesson: (lesson: Lesson) => void;
  onDeleteLesson: (id: string) => void;
  onOpenDeck: (deck: FlashcardDeck) => void;
  onDeleteDeck: (id: string) => void;
  onOpenQuiz: (quiz: SavedQuiz) => void;
  onDeleteQuiz: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

type TabKey = 'lessons' | 'decks' | 'quizzes' | 'notes';

export default function NotebookView({
  lessons,
  decks,
  quizzes,
  notes,
  onOpenLesson,
  onDeleteLesson,
  onOpenDeck,
  onDeleteDeck,
  onOpenQuiz,
  onDeleteQuiz,
  onDeleteNote,
}: NotebookViewProps) {
  const [tab, setTab] = useState<TabKey>('lessons');

  return (
    <div className="mx-auto max-w-[980px] px-4 pt-8 pb-20 sm:px-6">
      <div>
        <h1 className="font-hand text-4xl font-bold text-[#2e2a25] sm:text-5xl">
          My Study Notebook
        </h1>
        <p className="mt-1.5 text-[15.5px] text-[#5c554c]">
          Everything is saved privately in your browser — no account or cloud payment required.
        </p>
      </div>

      {/* Tab strip */}
      <div className="mt-6 flex flex-wrap items-center gap-1 rounded-xl bg-[#f1eadc] p-1 w-fit">
        {(
          [
            ['lessons', `Lessons (${lessons.length})`, BookOpen],
            ['decks', `Flashcards (${decks.length})`, Layers],
            ['quizzes', `Quizzes (${quizzes.length})`, CheckSquare],
            ['notes', `Notes (${notes.length})`, StickyNote],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors tabular-nums ${
              tab === key
                ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                : 'text-[#6b6358] hover:text-[#2e2a25]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="paper-sheet mt-6 p-6 sm:p-8">
        {tab === 'lessons' && (
          <div className="divide-y divide-[#e6ddd0]">
            {lessons.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#787066]">
                No saved lessons yet. Start a topic from Home to save it here automatically.
              </p>
            ) : (
              lessons.map((lesson) => (
                <div key={lesson.id} className="notebook-row flex items-center justify-between gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h3 className="truncate text-[16px] font-semibold text-[#2e2a25]">
                      {lesson.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#787066]">
                      {lesson.scenes.length} scenes
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {lesson.source === 'offline-guide' ? 'Built-in guide' : 'Custom lesson'}
                      {lesson.lastSceneIndex && lesson.lastSceneIndex > 0 ? (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          Paused at scene {lesson.lastSceneIndex + 1}
                        </>
                      ) : null}
                    </p>
                  </button>
                  {lesson.source !== 'offline-guide' && (
                    <button
                      type="button"
                      onClick={() => onDeleteLesson(lesson.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#787066] hover:bg-[#f8e1e6] hover:text-[#994959]"
                      aria-label={`Delete ${lesson.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'decks' && (
          <div className="divide-y divide-[#e6ddd0]">
            {decks.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#787066]">No flashcard decks saved yet.</p>
            ) : (
              decks.map((deck) => (
                <div key={deck.id} className="notebook-row flex items-center justify-between gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => onOpenDeck(deck)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h3 className="truncate text-[16px] font-semibold text-[#2e2a25]">
                      {deck.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#787066] tabular-nums">
                      {deck.cards.length} cards
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {deck.cards.filter((c) => c.status === 'known').length} known
                    </p>
                  </button>
                  {deck.source !== 'offline-guide' && (
                    <button
                      type="button"
                      onClick={() => onDeleteDeck(deck.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#787066] hover:bg-[#f8e1e6] hover:text-[#994959]"
                      aria-label={`Delete ${deck.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'quizzes' && (
          <div className="divide-y divide-[#e6ddd0]">
            {quizzes.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#787066]">No quizzes saved yet.</p>
            ) : (
              quizzes.map((quiz) => (
                <div key={quiz.id} className="notebook-row flex items-center justify-between gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => onOpenQuiz(quiz)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h3 className="truncate text-[16px] font-semibold text-[#2e2a25]">
                      {quiz.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#787066] tabular-nums">
                      {quiz.questions.length} questions
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {quiz.difficulty}
                      {typeof quiz.score === 'number' ? (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          Last score: {quiz.score}/{quiz.questions.length}
                        </>
                      ) : null}
                    </p>
                  </button>
                  {quiz.source !== 'offline-guide' && (
                    <button
                      type="button"
                      onClick={() => onDeleteQuiz(quiz.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#787066] hover:bg-[#f8e1e6] hover:text-[#994959]"
                      aria-label={`Delete ${quiz.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-5">
            {notes.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#787066]">
                No saved study notes yet. Click &ldquo;Save note&rdquo; during any lesson or after analyzing a file.
              </p>
            ) : (
              notes.map((n) => (
                <article key={n.id} className="paper-note p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-hand text-2xl font-bold text-[#2e2a25]">{n.title}</h3>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#787066] hover:bg-[#f8e1e6] hover:text-[#994959]"
                      aria-label={`Delete note ${n.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#4f4840]">
                    {n.content}
                  </p>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
