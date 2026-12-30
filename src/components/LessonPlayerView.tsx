import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  MessageCircle,
  BookOpen,
  FileText,
  Layers,
  CheckSquare,
  Send,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import type { Lesson, TutorMessage, VoiceSettings } from '../types';
import WhiteboardCanvas from './WhiteboardCanvas';
import VoiceSettingsPanel from './VoiceSettingsPanel';
import {
  pauseNarration,
  resumeNarration,
  speakTeacherText,
  stopNarration,
} from '../utils/voiceEngine';
import { askLessonQuestionApi } from '../utils/api';

interface LessonPlayerViewProps {
  lesson: Lesson;
  voiceSettings: VoiceSettings;
  onVoiceSettingsChange: (next: VoiceSettings) => void;
  onBack: () => void;
  onSaveProgress: (lessonId: string, sceneIndex: number) => void;
  onCreateFlashcards: (topic: string, contextNotes: string) => void;
  onCreateQuiz: (topic: string, contextNotes: string) => void;
  onSaveNote: (lessonId: string, title: string, content: string) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2] as const;

const QUICK_QUESTIONS = [
  'Explain this more simply',
  'Give another example',
  'Why does this happen?',
  'Explain in Hinglish',
  'Explain this diagram',
];

export default function LessonPlayerView({
  lesson,
  voiceSettings,
  onVoiceSettingsChange,
  onBack,
  onSaveProgress,
  onCreateFlashcards,
  onCreateQuiz,
  onSaveNote,
}: LessonPlayerViewProps) {
  const [sceneIndex, setSceneIndex] = useState(() =>
    Math.min(Math.max(0, lesson.lastSceneIndex || 0), Math.max(0, lesson.scenes.length - 1)),
  );
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasStartedVoice, setHasStartedVoice] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [showNotes, setShowNotes] = useState(true);
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  // Q&A state
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaMessages, setQaMessages] = useState<TutorMessage[]>([]);
  const [qaError, setQaError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const narrationActiveRef = useRef(false);
  const voicePausedRef = useRef(false);

  const scene = lesson.scenes[sceneIndex] || lesson.scenes[0];
  const totalScenes = lesson.scenes.length;

  const fullContextNotes = lesson.scenes
    .map((s, i) => `Scene ${i + 1}: ${s.title}. ${s.explanationNotes} ${s.example || ''}`)
    .join('\n');

  // Stop speech cleanly when unmounting
  useEffect(() => {
    return () => {
      stopNarration();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Reset playback cleanly whenever lesson or sceneIndex changes
  useEffect(() => {
    setProgress(0);
    lastFrameRef.current = null;
    setVoiceError(null);
    voicePausedRef.current = false;
    onSaveProgress(lesson.id, sceneIndex);

    stopNarration();
    narrationActiveRef.current = false;

    if (isPlaying && voiceSettings.enabled && !voiceSettings.textOnly && scene?.narration) {
      setHasStartedVoice(true);
      narrationActiveRef.current = true;
      speakTeacherText(scene.narration, voiceSettings, speed, {
        onEnd: () => {
          narrationActiveRef.current = false;
        },
        onError: (msg) => {
          narrationActiveRef.current = false;
          setVoiceError(msg);
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id, sceneIndex]);

  // Drawing timeline animation loop
  useEffect(() => {
    if (!isPlaying || !scene) {
      lastFrameRef.current = null;
      return;
    }

    const durationMs = Math.max(8, scene.durationSec || 20) * 1000;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = (now - lastFrameRef.current) * speed;
      lastFrameRef.current = now;

      setProgress((prev) => {
        const next = prev + delta / durationMs;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
    };
  }, [isPlaying, speed, scene]);

  // Track fullscreen events
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (narrationActiveRef.current) {
        pauseNarration();
        voicePausedRef.current = true;
      }
      return;
    }

    // If scene finished, replay from start
    if (progress >= 0.99) {
      handleReplayScene();
      return;
    }

    setIsPlaying(true);
    if (voiceSettings.enabled && !voiceSettings.textOnly && scene?.narration) {
      if (voicePausedRef.current) {
        resumeNarration();
        voicePausedRef.current = false;
      } else if (!hasStartedVoice || !narrationActiveRef.current) {
        setHasStartedVoice(true);
        narrationActiveRef.current = true;
        speakTeacherText(scene.narration, voiceSettings, speed, {
          onEnd: () => {
            narrationActiveRef.current = false;
          },
          onError: (msg) => {
            narrationActiveRef.current = false;
            setVoiceError(msg);
          },
        });
      }
    }
  };

  const handleReplayScene = useCallback(() => {
    setProgress(0);
    lastFrameRef.current = null;
    voicePausedRef.current = false;
    setVoiceError(null);
    setIsPlaying(true);
    stopNarration();
    if (voiceSettings.enabled && !voiceSettings.textOnly && scene?.narration) {
      setHasStartedVoice(true);
      narrationActiveRef.current = true;
      speakTeacherText(scene.narration, voiceSettings, speed, {
        onEnd: () => {
          narrationActiveRef.current = false;
        },
        onError: (msg) => {
          narrationActiveRef.current = false;
          setVoiceError(msg);
        },
      });
    }
  }, [scene, speed, voiceSettings]);

  const handleRestartLesson = () => {
    stopNarration();
    if (sceneIndex === 0) {
      handleReplayScene();
    } else {
      setSceneIndex(0);
      setIsPlaying(true);
    }
  };

  const handleSceneChange = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), totalScenes - 1);
    stopNarration();
    setSceneIndex(clamped);
    setIsPlaying(true);
  };

  const handleToggleVoice = () => {
    const nextEnabled = !(voiceSettings.enabled && !voiceSettings.textOnly);
    const next: VoiceSettings = {
      ...voiceSettings,
      enabled: nextEnabled,
      textOnly: !nextEnabled,
    };
    onVoiceSettingsChange(next);
    if (!nextEnabled) {
      stopNarration();
      narrationActiveRef.current = false;
      voicePausedRef.current = false;
    } else if (isPlaying && scene?.narration) {
      narrationActiveRef.current = true;
      speakTeacherText(scene.narration, next, speed, {
        onEnd: () => {
          narrationActiveRef.current = false;
        },
        onError: (msg) => setVoiceError(msg),
      });
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (isPlaying && voiceSettings.enabled && !voiceSettings.textOnly && scene?.narration && narrationActiveRef.current) {
      speakTeacherText(scene.narration, voiceSettings, nextSpeed, {
        onEnd: () => {
          narrationActiveRef.current = false;
        },
        onError: (msg) => setVoiceError(msg),
      });
    }
  };

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if iframe restricts native fullscreen
    }
  };

  const handleAsk = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || !scene) return;

    // Pause gently while answering so student doesn't lose their place
    if (isPlaying) {
      setIsPlaying(false);
      if (narrationActiveRef.current) {
        pauseNarration();
        voicePausedRef.current = true;
      }
    }

    setQaError(null);
    setQuestion('');
    setAsking(true);

    const userMsg: TutorMessage = {
      id: `m-u-${Date.now()}`,
      role: 'student',
      text: q,
      sceneTitle: scene.title,
      createdAt: Date.now(),
    };
    setQaMessages((prev) => [...prev, userMsg]);

    if (q.toLowerCase().includes('repeat this scene')) {
      setAsking(false);
      handleReplayScene();
      return;
    }

    try {
      const labels = scene.elements.map((e) => e.label || '').filter(Boolean);
      const answer = await askLessonQuestionApi({
        question: q,
        lessonTitle: lesson.title,
        sceneTitle: scene.title,
        sceneNotes: `${scene.explanationNotes} ${scene.narration}`,
        sceneLabels: labels,
      });

      const botMsg: TutorMessage = {
        id: `m-t-${Date.now()}`,
        role: 'teacher',
        text: answer,
        sceneTitle: scene.title,
        createdAt: Date.now(),
      };
      setQaMessages((prev) => [...prev, botMsg]);

      if (voiceSettings.enabled && !voiceSettings.textOnly) {
        narrationActiveRef.current = true;
        speakTeacherText(answer, voiceSettings, speed, {
          onEnd: () => {
            narrationActiveRef.current = false;
          },
          onError: (msg) => setVoiceError(msg),
        });
      }
    } catch (err) {
      setQaError(
        err instanceof Error
          ? err.message
          : 'Could not reach the tutor right now. You can keep reading the scene notes and resume anytime.',
      );
    } finally {
      setAsking(false);
    }
  };

  const handleSaveCurrentNote = () => {
    if (!scene) return;
    onSaveNote(
      lesson.id,
      `${lesson.title} — ${scene.title}`,
      `${scene.explanationNotes}${scene.highlightTip ? `\n\nTip: ${scene.highlightTip}` : ''}${scene.example ? `\nExample: ${scene.example}` : ''}`,
    );
    setNoteSavedToast(true);
    window.setTimeout(() => setNoteSavedToast(false), 2400);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setProgress(ratio);
  };

  if (!scene) return null;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-5 pb-16 sm:px-6">
      {/* Top lesson breadcrumb & quick actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopNarration();
              onBack();
            }}
            className="hand-btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-sm font-medium whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-hand truncate text-3xl font-bold leading-tight text-[#2e2a25] sm:text-4xl">
              {lesson.title}
            </h1>
            <p className="truncate text-xs text-[#787066]">
              Scene {sceneIndex + 1} of {totalScenes}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {lesson.source === 'offline-guide' ? 'Built-in sketchbook guide' : 'Custom whiteboard lesson'}
              {lesson.sourceDocName ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  From {lesson.sourceDocName}
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCreateFlashcards(lesson.title, fullContextNotes)}
            className="hand-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            <Layers className="h-3.5 w-3.5 text-[#625085]" />
            <span>Flashcards</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateQuiz(lesson.title, fullContextNotes)}
            className="hand-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            <CheckSquare className="h-3.5 w-3.5 text-[#4a7051]" />
            <span>Quiz me</span>
          </button>
          <button
            type="button"
            onClick={handleSaveCurrentNote}
            className="hand-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            {noteSavedToast ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#4a7051]" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5 text-[#a95d40]" />
                <span>Save note</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Honest notice if offline fallback or voice unavailable */}
      {lesson.notice && (
        <div className="mb-4 rounded-2xl border border-[#e3d2b0] bg-[#fbf3df] px-4 py-3 text-sm text-[#6b4f1b]">
          {lesson.notice}
        </div>
      )}

      {/* Scene chapter strip */}
      <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1">
        {lesson.scenes.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => handleSceneChange(idx)}
            className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              idx === sceneIndex
                ? 'border-[#5b4b7d] bg-[#ebe5f5] text-[#3d2f5a]'
                : idx < sceneIndex
                  ? 'border-[#d8cdba] bg-[#f4efe4] text-[#4e473f] hover:bg-[#ebe3d3]'
                  : 'border-[#e4dac8] bg-[#fffdf9] text-[#6d655b] hover:bg-[#f4efe4]'
            }`}
          >
            <span className="tabular-nums">{idx + 1}.</span> {s.title}
          </button>
        ))}
      </div>

      {/* Main Whiteboard Stage */}
      <div
        ref={stageRef}
        className={`${isFullscreen ? 'bg-[#faf6ee] p-6' : ''}`}
      >
        <WhiteboardCanvas
          scene={scene}
          progress={progress}
          isDrawingActive={isPlaying}
        />

        {/* Pencil-drawn progress bar */}
        <div className="mt-3 flex items-center gap-3">
          <div
            onClick={handleScrub}
            role="slider"
            aria-label="Lesson drawing progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') setProgress((p) => Math.min(1, p + 0.08));
              if (e.key === 'ArrowLeft') setProgress((p) => Math.max(0, p - 0.08));
            }}
            className="group relative h-5 flex-1 cursor-pointer select-none"
          >
            <svg viewBox="0 0 600 16" preserveAspectRatio="none" className="h-full w-full">
              <path
                d="M 2 9 Q 150 6, 300 10 T 598 8"
                fill="none"
                stroke="#d9cebb"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M 2 9 Q 150 6, 300 10 T 598 8"
                fill="none"
                stroke="#625085"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeDasharray="600"
                strokeDashoffset={600 * (1 - progress)}
              />
            </svg>
            <span
              className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#493b68] bg-[#fffdf9] shadow-sm transition-transform group-hover:scale-110"
              style={{ left: `${progress * 100}%` }}
            />
          </div>
          <span className="font-mono-math w-11 shrink-0 text-right text-xs text-[#6b6358] tabular-nums">
            {Math.round(progress * 100)}%
          </span>
        </div>

        {/* Whiteboard Controls Bar */}
        <div className="paper-note mt-3 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="hand-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? 'Pause' : progress >= 0.99 ? 'Replay' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleReplayScene}
              className="hand-btn-secondary inline-flex h-10 w-10 items-center justify-center"
              title="Replay current scene"
              aria-label="Replay current scene"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleRestartLesson}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap"
              title="Restart lesson from beginning"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <div className="mx-1 hidden h-6 w-px bg-[#dfd6c5] sm:block" />

            <button
              type="button"
              disabled={sceneIndex === 0}
              onClick={() => handleSceneChange(sceneIndex - 1)}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1 px-3 text-xs font-medium whitespace-nowrap"
              aria-label="Previous scene"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              disabled={sceneIndex >= totalScenes - 1}
              onClick={() => handleSceneChange(sceneIndex + 1)}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1 px-3 text-xs font-medium whitespace-nowrap"
              aria-label="Next scene"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed selector */}
            <div className="flex items-center rounded-xl bg-[#f1eadc] p-0.5">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeedChange(s)}
                  className={`font-mono-math rounded-lg px-2 py-1 text-xs font-medium tabular-nums transition-colors ${
                    speed === s
                      ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                      : 'text-[#6d655b] hover:text-[#2e2a25]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleToggleVoice}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap"
              title="Toggle voice narration"
            >
              {voiceSettings.enabled && !voiceSettings.textOnly ? (
                <Volume2 className="h-4 w-4 text-[#625085]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#787066]" />
              )}
              <span className="hidden md:inline">
                {voiceSettings.enabled && !voiceSettings.textOnly ? 'Voice on' : 'Muted'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowVoicePanel((v) => !v)}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap"
              title="Choose voice and pace"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Voice</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className="hand-btn-secondary inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap"
              title="Toggle explanation text"
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{showNotes ? 'Hide text' : 'Show text'}</span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="hand-btn-secondary inline-flex h-10 w-10 items-center justify-center"
              title="Toggle fullscreen whiteboard"
              aria-label="Toggle fullscreen whiteboard"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {voiceError && (
        <div className="mt-3 rounded-xl border border-[#e3d2b0] bg-[#fbf3df] px-4 py-2.5 text-xs text-[#6b4f1b]">
          {voiceError}
        </div>
      )}

      {showVoicePanel && (
        <div className="mt-4">
          <VoiceSettingsPanel
            settings={voiceSettings}
            onChange={(next) => {
              onVoiceSettingsChange(next);
            }}
            onClose={() => setShowVoicePanel(false)}
          />
        </div>
      )}

      {/* Lower Notebook Grid: Teacher Explanation + Interactive Q&A */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {showNotes && (
          <section className="paper-sheet paper-ruled p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-medium text-[#625085]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Teacher&apos;s paper notes · Scene {sceneIndex + 1}</span>
            </div>
            <h2 className="font-hand mt-1.5 text-3xl font-bold text-[#2e2a25]">
              {scene.title}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.7] text-[#35302a]">
              {scene.narration}
            </p>
            <div className="mt-4 border-t border-[#e8dfd0] pt-4 text-sm leading-relaxed text-[#4f4840]">
              <p className="font-semibold text-[#2e2a25]">Key idea</p>
              <p className="mt-1">{scene.explanationNotes}</p>
            </div>
            {scene.example && (
              <div className="mt-4 rounded-xl bg-[#e3eff7]/65 px-4 py-3 text-sm text-[#2e5570]">
                <span className="font-semibold">Example: </span>
                {scene.example}
              </div>
            )}
            {scene.highlightTip && (
              <div className="mt-3 rounded-xl bg-[#f8eed8]/75 px-4 py-3 text-sm text-[#6b4f1b]">
                <span className="font-semibold">Remember: </span>
                {scene.highlightTip}
              </div>
            )}

            {/* Lesson objectives & key terms on last scene or summary */}
            {lesson.keyTerms.length > 0 && sceneIndex === totalScenes - 1 && (
              <div className="mt-6 border-t border-[#e5dccb] pt-5">
                <h3 className="font-hand text-2xl font-bold text-[#2e2a25]">Key terms to keep</h3>
                <dl className="mt-3 space-y-2.5 text-sm">
                  {lesson.keyTerms.map((kt, i) => (
                    <div key={i} className="leading-relaxed">
                      <dt className="inline font-semibold text-[#2e2a25]">{kt.term}: </dt>
                      <dd className="inline text-[#5c554c]">{kt.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>
        )}

        {/* Pause & Ask Teacher Card */}
        <section className={`paper-sheet flex flex-col p-6 ${showNotes ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
          <div className="flex items-center gap-2 text-xs font-medium text-[#3f6f8f]">
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Pause &amp; ask your teacher</span>
          </div>
          <h3 className="font-hand mt-1 text-3xl font-bold text-[#2e2a25]">
            Got a question about this step?
          </h3>
          <p className="mt-1 text-sm text-[#6b6358]">
            Your drawing stays paused right where you left off so you can resume anytime.
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((qq) => (
              <button
                key={qq}
                type="button"
                disabled={asking}
                onClick={() => handleAsk(qq)}
                className="rounded-lg border border-[#dfd6c5] bg-[#faf5ec] px-2.5 py-1.5 text-xs text-[#4a433b] transition-colors hover:border-[#b7a5d1] hover:bg-[#efeaf7] disabled:opacity-50"
              >
                {qq}
              </button>
            ))}
          </div>

          {/* Conversation log */}
          <div className="mt-4 max-h-[260px] flex-1 space-y-3 overflow-y-auto pr-1">
            {qaMessages.length === 0 && (
              <p className="py-4 text-center text-xs text-[#8a8073]">
                Pick a shortcut above or write your own question below.
              </p>
            )}
            {qaMessages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === 'student'
                    ? 'ml-6 bg-[#ebe5f5] text-[#352a4e]'
                    : 'mr-4 border border-[#e3d9c5] bg-[#fffbf2] text-[#35302a]'
                }`}
              >
                <p className="mb-0.5 text-[11px] font-semibold text-[#787066]">
                  {m.role === 'student' ? 'You' : 'Teacher'}
                </p>
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
            {asking && (
              <p className="text-xs italic text-[#787066]">Thinking of the simplest way to explain...</p>
            )}
            {qaError && (
              <p className="rounded-xl bg-[#f8e1e6] px-3 py-2 text-xs text-[#7d3848]">{qaError}</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(question);
            }}
            className="mt-4 flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask why, or request a simpler example..."
              className="sketch-input min-w-0 flex-1 px-3.5 py-2.5 text-sm text-[#2e2a25] placeholder:text-[#8f8578]"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="hand-btn-primary inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center"
              aria-label="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
