import { useEffect, useState } from 'react';
import { Volume2, VolumeX, Menu, X } from 'lucide-react';
import type {
  AppView,
  FlashcardDeck,
  Lesson,
  QuizDifficulty,
  SavedQuiz,
  StudyNote,
  UploadedStudyDoc,
  VoiceSettings,
} from './types';
import {
  OFFLINE_LESSONS,
  SAMPLE_FLASHCARD_DECK,
  SAMPLE_QUIZ,
} from './data/offlineLessons';
import {
  loadDecks,
  loadLessonLanguage,
  loadLessons,
  loadQuizzes,
  loadStudyNotes,
  loadUploadedDocs,
  loadVoiceSettings,
  removeDeck,
  removeLesson,
  removeQuiz,
  removeStudyNote,
  removeUploadedDoc,
  saveDeck,
  saveLesson,
  saveLessonLanguage,
  saveQuiz,
  saveStudyNote,
  saveUploadedDoc,
  saveVoiceSettings,
} from './utils/storage';
import {
  generateFlashcardsApi,
  generateLessonApi,
  generateQuizApi,
} from './utils/api';
import { stopNarration } from './utils/voiceEngine';
import HomeView from './components/HomeView';
import LessonPlayerView from './components/LessonPlayerView';
import UploadNotesView from './components/UploadNotesView';
import FlashcardsView from './components/FlashcardsView';
import QuizView from './components/QuizView';
import NotebookView from './components/NotebookView';
import VoiceSettingsPanel from './components/VoiceSettingsPanel';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showGlobalVoiceModal, setShowGlobalVoiceModal] = useState(false);

  const [savedLessons, setSavedLessons] = useState<Lesson[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([SAMPLE_FLASHCARD_DECK]);
  const [quizzes, setQuizzes] = useState<SavedQuiz[]>([SAMPLE_QUIZ]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedStudyDoc[]>([]);

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeck | null>(SAMPLE_FLASHCARD_DECK);
  const [activeQuiz, setActiveQuiz] = useState<SavedQuiz | null>(SAMPLE_QUIZ);

  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(loadVoiceSettings);
  const [lessonLanguage, setLessonLanguage] = useState<'English' | 'Hinglish'>(loadLessonLanguage);

  const [generatingLesson, setGeneratingLesson] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);

  const [generatingDeck, setGeneratingDeck] = useState(false);
  const [deckError, setDeckError] = useState<string | null>(null);

  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  // Load locally saved learning history from IndexedDB on boot
  useEffect(() => {
    let alive = true;
    (async () => {
      const [ls, ds, qs, ns, docs] = await Promise.all([
        loadLessons(),
        loadDecks(),
        loadQuizzes(),
        loadStudyNotes(),
        loadUploadedDocs(),
      ]);
      if (!alive) return;
      setSavedLessons(ls);
      const mergedDecks = ds.some((d) => d.id === SAMPLE_FLASHCARD_DECK.id)
        ? ds
        : [...ds, SAMPLE_FLASHCARD_DECK];
      setDecks(mergedDecks);
      setActiveDeck(mergedDecks[0] || SAMPLE_FLASHCARD_DECK);

      const mergedQuizzes = qs.some((q) => q.id === SAMPLE_QUIZ.id)
        ? qs
        : [...qs, SAMPLE_QUIZ];
      setQuizzes(mergedQuizzes);
      setActiveQuiz(mergedQuizzes[0] || SAMPLE_QUIZ);

      setNotes(ns);
      setUploadedDocs(docs);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const navigate = (next: AppView) => {
    stopNarration();
    setMobileMenuOpen(false);
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVoiceChange = (next: VoiceSettings) => {
    setVoiceSettings(next);
    saveVoiceSettings(next);
  };

  const handleLanguageChange = (lang: 'English' | 'Hinglish') => {
    setLessonLanguage(lang);
    saveLessonLanguage(lang);
  };

  const handleOpenLesson = (lesson: Lesson) => {
    stopNarration();
    setLessonError(null);
    setActiveLesson(lesson);
    setView('lesson');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartTopicLesson = async (
    topic: string,
    doc?: UploadedStudyDoc,
    chapterFocus?: string,
  ) => {
    const cleaned = topic.trim();
    if (!cleaned && !doc) return;

    setLessonError(null);
    setGeneratingLesson(true);
    try {
      const lesson = await generateLessonApi({
        topic: cleaned || doc?.name || 'Uploaded Notes',
        language: lessonLanguage,
        chapterFocus,
        doc,
      });
      const nextLessons = [lesson, ...savedLessons.filter((l) => l.id !== lesson.id)];
      setSavedLessons(nextLessons);
      await saveLesson(lesson);
      setActiveLesson(lesson);
      setView('lesson');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate this lesson right now. Try again shortly or open a built-in guide.';

      // Match a built-in lesson cleanly if user searched a starter topic offline
      const match = OFFLINE_LESSONS.find((l) => {
        const t = cleaned.toLowerCase();
        return t.length >= 3 && (l.topic.toLowerCase().includes(t) || t.includes(l.topic.toLowerCase()));
      });
      if (match && !doc) {
        const withNotice: Lesson = {
          ...match,
          notice: `${msg} Opened the built-in offline guide for "${match.title}" instead.`,
        };
        setActiveLesson(withNotice);
        setView('lesson');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setLessonError(msg);
      }
    } finally {
      setGeneratingLesson(false);
    }
  };

  const handleSaveLessonProgress = async (lessonId: string, sceneIndex: number) => {
    const existing = savedLessons.find((l) => l.id === lessonId);
    if (!existing || existing.source === 'offline-guide') return;
    if (existing.lastSceneIndex === sceneIndex) return;
    const updated = { ...existing, lastSceneIndex: sceneIndex };
    setSavedLessons((prev) => prev.map((l) => (l.id === lessonId ? updated : l)));
    await saveLesson(updated);
  };

  const handleDeleteLesson = async (id: string) => {
    setSavedLessons((prev) => prev.filter((l) => l.id !== id));
    await removeLesson(id);
    if (activeLesson?.id === id) setActiveLesson(null);
  };

  const handleCreateFlashcards = async (
    topic: string,
    contextNotes?: string,
    doc?: UploadedStudyDoc,
  ) => {
    setDeckError(null);
    setGeneratingDeck(true);
    setView('flashcards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const deck = await generateFlashcardsApi({
        topic,
        contextNotes,
        count: 8,
        doc,
      });
      setDecks((prev) => [deck, ...prev.filter((d) => d.id !== deck.id)]);
      setActiveDeck(deck);
      await saveDeck(deck);
    } catch (err) {
      setDeckError(
        err instanceof Error
          ? err.message
          : 'Could not generate flashcards right now. You can continue reviewing your saved decks.',
      );
    } finally {
      setGeneratingDeck(false);
    }
  };

  const handleUpdateDeck = async (deck: FlashcardDeck) => {
    setDecks((prev) => {
      const exists = prev.some((d) => d.id === deck.id);
      return exists ? prev.map((d) => (d.id === deck.id ? deck : d)) : [deck, ...prev];
    });
    setActiveDeck(deck);
    await saveDeck(deck);
  };

  const handleDeleteDeck = async (id: string) => {
    setDecks((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (activeDeck?.id === id) setActiveDeck(next[0] || null);
      return next;
    });
    await removeDeck(id);
  };

  const handleCreateQuiz = async (
    topic: string,
    difficulty: QuizDifficulty,
    contextNotes?: string,
    doc?: UploadedStudyDoc,
  ) => {
    setQuizError(null);
    setGeneratingQuiz(true);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const quiz = await generateQuizApi({
        topic,
        difficulty,
        contextNotes,
        count: 6,
        doc,
      });
      setQuizzes((prev) => [quiz, ...prev.filter((q) => q.id !== quiz.id)]);
      setActiveQuiz(quiz);
      await saveQuiz(quiz);
    } catch (err) {
      setQuizError(
        err instanceof Error
          ? err.message
          : 'Could not create this quiz right now. Your saved worksheets remain available.',
      );
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleSaveCompletedQuiz = async (quiz: SavedQuiz) => {
    setQuizzes((prev) => {
      const exists = prev.some((q) => q.id === quiz.id);
      return exists ? prev.map((q) => (q.id === quiz.id ? quiz : q)) : [quiz, ...prev];
    });
    setActiveQuiz(quiz);
    await saveQuiz(quiz);
  };

  const handleDeleteQuiz = async (id: string) => {
    setQuizzes((prev) => {
      const next = prev.filter((q) => q.id !== id);
      if (activeQuiz?.id === id) setActiveQuiz(next[0] || null);
      return next;
    });
    await removeQuiz(id);
  };

  const handleSaveNote = async (lessonId: string | undefined, title: string, content: string) => {
    const note: StudyNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lessonId,
      title,
      content,
      createdAt: Date.now(),
    };
    setNotes((prev) => [note, ...prev]);
    await saveStudyNote(note);
  };

  const handleDeleteNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await removeStudyNote(id);
  };

  const handleSaveDoc = async (doc: UploadedStudyDoc) => {
    setUploadedDocs((prev) => [doc, ...prev.filter((d) => d.id !== doc.id)]);
    await saveUploadedDoc(doc);
  };

  const handleDeleteDoc = async (id: string) => {
    setUploadedDocs((prev) => prev.filter((d) => d.id !== id));
    await removeUploadedDoc(id);
  };

  const navItems: Array<{ key: AppView; label: string }> = [
    { key: 'home', label: 'Home' },
    { key: 'upload', label: 'Upload Notes' },
    { key: 'flashcards', label: 'Flash Cards' },
    { key: 'quiz', label: 'Quiz Time' },
    { key: 'notebook', label: 'Notebook' },
  ];

  const allLessonsForNotebook = [
    ...savedLessons,
    ...OFFLINE_LESSONS.filter((ol) => !savedLessons.some((sl) => sl.id === ol.id)),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#e4dac8] bg-[#faf6ee]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-hand shrink-0 whitespace-nowrap text-[1.65rem] font-bold tracking-tight text-[#2e2a25] sm:text-[1.85rem]"
          >
            HUSS HUSS HUSS WHITEBOARD
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className={`shrink-0 whitespace-nowrap text-sm transition-colors ${
                  view === item.key || (view === 'lesson' && item.key === 'home')
                    ? 'font-semibold text-[#5b4b7d] underline decoration-[#b7a5d1] decoration-2 underline-offset-8'
                    : 'font-medium text-[#5c554c] hover:text-[#2e2a25]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: One quiet primary utility button (Voice settings) + mobile menu trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGlobalVoiceModal((v) => !v)}
              className="hand-btn-secondary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs font-medium"
            >
              {voiceSettings.enabled && !voiceSettings.textOnly ? (
                <Volume2 className="h-3.5 w-3.5 text-[#625085]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#787066]" />
              )}
              <span className="hidden sm:inline">Voice</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="hand-btn-secondary flex h-9 w-9 items-center justify-center md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-[#e4dac8] bg-[#fffdf9] px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm ${
                    view === item.key
                      ? 'bg-[#ebe5f5] font-semibold text-[#3d2f5a]'
                      : 'text-[#4f4840] hover:bg-[#f4efe4]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* Global voice settings overlay */}
      {showGlobalVoiceModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#2e2a25]/25 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGlobalVoiceModal(false);
          }}
        >
          <div className="w-full max-w-[560px]">
            <VoiceSettingsPanel
              settings={voiceSettings}
              onChange={handleVoiceChange}
              onClose={() => setShowGlobalVoiceModal(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            recentLessons={savedLessons}
            starterLessons={OFFLINE_LESSONS}
            lessonLanguage={lessonLanguage}
            isGenerating={generatingLesson}
            generationError={lessonError}
            onLanguageChange={handleLanguageChange}
            onStartLesson={(topic) => handleStartTopicLesson(topic)}
            onOpenLesson={handleOpenLesson}
            onNavigate={(v) => navigate(v)}
            onDismissError={() => setLessonError(null)}
          />
        )}

        {view === 'lesson' && activeLesson && (
          <LessonPlayerView
            lesson={activeLesson}
            voiceSettings={voiceSettings}
            onVoiceSettingsChange={handleVoiceChange}
            onBack={() => navigate('home')}
            onSaveProgress={handleSaveLessonProgress}
            onCreateFlashcards={(topic, ctx) => handleCreateFlashcards(topic, ctx)}
            onCreateQuiz={(topic, ctx) => handleCreateQuiz(topic, 'easy', ctx)}
            onSaveNote={(lessonId, title, content) => handleSaveNote(lessonId, title, content)}
          />
        )}

        {view === 'upload' && (
          <UploadNotesView
            savedDocs={uploadedDocs}
            onSaveDoc={handleSaveDoc}
            onDeleteDoc={handleDeleteDoc}
            isBusyLesson={generatingLesson}
            onTeachDocWithWhiteboard={(doc, chapterFocus) =>
              handleStartTopicLesson(chapterFocus || doc.name, doc, chapterFocus)
            }
            onGenerateFlashcardsFromDoc={(doc) =>
              handleCreateFlashcards(doc.name, doc.textContent, doc)
            }
            onGenerateQuizFromDoc={(doc) =>
              handleCreateQuiz(doc.name, 'easy', doc.textContent, doc)
            }
            onSaveStudyNote={(title, content) => handleSaveNote(undefined, title, content)}
          />
        )}

        {view === 'flashcards' && (
          <FlashcardsView
            decks={decks}
            activeDeck={activeDeck}
            isGenerating={generatingDeck}
            error={deckError}
            onSelectDeck={(d) => setActiveDeck(d)}
            onGenerateDeck={(topic) => handleCreateFlashcards(topic)}
            onUpdateDeck={handleUpdateDeck}
          />
        )}

        {view === 'quiz' && (
          <QuizView
            quizzes={quizzes}
            activeQuiz={activeQuiz}
            isGenerating={generatingQuiz}
            error={quizError}
            onSelectQuiz={(q) => setActiveQuiz(q)}
            onGenerateQuiz={(topic, difficulty) => handleCreateQuiz(topic, difficulty)}
            onSaveCompletedQuiz={handleSaveCompletedQuiz}
            onLearnWeakTopic={(topic) => handleStartTopicLesson(topic)}
          />
        )}

        {view === 'notebook' && (
          <NotebookView
            lessons={allLessonsForNotebook}
            decks={decks}
            quizzes={quizzes}
            notes={notes}
            onOpenLesson={handleOpenLesson}
            onDeleteLesson={handleDeleteLesson}
            onOpenDeck={(d) => {
              setActiveDeck(d);
              navigate('flashcards');
            }}
            onDeleteDeck={handleDeleteDeck}
            onOpenQuiz={(q) => {
              setActiveQuiz(q);
              navigate('quiz');
            }}
            onDeleteQuiz={handleDeleteQuiz}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </main>

      {/* Quiet paper footer */}
      <footer className="border-t border-[#e6ddd0] bg-[#faf6ee] py-6 text-center text-xs text-[#787066]">
        <p className="font-hand text-xl font-semibold text-[#5c554c]">
          HUSS HUSS HUSS WHITEBOARD
        </p>
        <p className="mt-1">
          Free-tier study companion · Saved privately in your browser · Browser-native voice narration
        </p>
      </footer>
    </div>
  );
}
