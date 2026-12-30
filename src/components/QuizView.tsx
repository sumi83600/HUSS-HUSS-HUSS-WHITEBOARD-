import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Plus,
  Presentation,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import type { QuizDifficulty, QuizResultAttempt, SavedQuiz } from '../types';

interface QuizViewProps {
  quizzes: SavedQuiz[];
  activeQuiz: SavedQuiz | null;
  isGenerating: boolean;
  error: string | null;
  onSelectQuiz: (quiz: SavedQuiz) => void;
  onGenerateQuiz: (topic: string, difficulty: QuizDifficulty) => void;
  onSaveCompletedQuiz: (quiz: SavedQuiz) => void;
  onLearnWeakTopic: (topic: string) => void;
}

export default function QuizView({
  quizzes,
  activeQuiz,
  isGenerating,
  error,
  onSelectQuiz,
  onGenerateQuiz,
  onSaveCompletedQuiz,
  onLearnWeakTopic,
}: QuizViewProps) {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('easy');
  const [step, setStep] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [attempts, setAttempts] = useState<QuizResultAttempt[]>([]);
  const [submittedCurrent, setSubmittedCurrent] = useState<QuizResultAttempt | null>(null);
  const [finished, setFinished] = useState(false);

  const quiz = activeQuiz || quizzes[0] || null;
  const totalQ = quiz?.questions.length || 0;
  const currentQ = quiz?.questions[step];

  const evaluateAnswer = (expected: string, actual: string, type: string): boolean => {
    const a = actual.trim().toLowerCase();
    const b = expected.trim().toLowerCase();
    if (!a) return false;
    if (type === 'short') {
      if (a === b || b.includes(a) || a.includes(b)) return true;
      const keyWords = b.split(/\s+/).filter((w) => w.length > 2);
      const matches = keyWords.filter((w) => a.includes(w));
      return keyWords.length > 0 && matches.length >= Math.ceil(keyWords.length * 0.6);
    }
    return a === b;
  };

  const resetRun = () => {
    setStep(0);
    setSelectedAnswer('');
    setAttempts([]);
    setSubmittedCurrent(null);
    setFinished(false);
  };

  const handleSubmit = () => {
    if (!currentQ || !selectedAnswer.trim()) return;
    const isCorrect = evaluateAnswer(currentQ.correctAnswer, selectedAnswer, currentQ.type);
    const entry: QuizResultAttempt = {
      questionId: currentQ.id,
      userAnswer: selectedAnswer.trim(),
      isCorrect,
    };
    setSubmittedCurrent(entry);
    setAttempts((prev) => [...prev, entry]);
  };

  const handleNext = () => {
    if (!quiz) return;
    if (step >= totalQ - 1) {
      const score = attempts.filter((a) => a.isCorrect).length;
      const weakSet = new Set<string>();
      attempts.forEach((a) => {
        if (!a.isCorrect) {
          const qObj = quiz.questions.find((q) => q.id === a.questionId);
          if (qObj?.topicTag) weakSet.add(qObj.topicTag);
        }
      });
      const completed: SavedQuiz = {
        ...quiz,
        attempts,
        score,
        weakTopics: Array.from(weakSet),
        completedAt: Date.now(),
      };
      onSaveCompletedQuiz(completed);
      setFinished(true);
      return;
    }
    setStep((s) => s + 1);
    setSelectedAnswer('');
    setSubmittedCurrent(null);
  };

  const finalScore = attempts.filter((a) => a.isCorrect).length;
  const weakTopics = quiz
    ? Array.from(
        new Set(
          attempts
            .filter((a) => !a.isCorrect)
            .map((a) => quiz.questions.find((q) => q.id === a.questionId)?.topicTag)
            .filter((t): t is string => Boolean(t)),
        ),
      )
    : [];

  return (
    <div className="mx-auto max-w-[840px] px-4 pt-8 pb-20 sm:px-6">
      <div className="text-center">
        <h1 className="font-hand text-4xl font-bold text-[#2e2a25] sm:text-5xl">
          Quiz Time
        </h1>
        <p className="mt-2 text-[15.5px] text-[#5c554c]">
          A gentle paper worksheet to test what clicked and spot anything worth revisiting on the whiteboard.
        </p>
      </div>

      {/* Create new quiz */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (topic.trim()) {
            resetRun();
            onGenerateQuiz(topic.trim(), difficulty);
            setTopic('');
          }
        }}
        className="paper-note mt-7 p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic for a new quiz worksheet (e.g. Gravity, Human Heart)..."
            className="sketch-input min-w-0 flex-1 px-3.5 py-2.5 text-sm"
          />
          <select
            aria-label="Quiz difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
            className="rounded-xl border-[1.5px] border-[#cdc0ab] bg-[#fffdf9] px-3 py-2.5 text-sm text-[#2e2a25]"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="difficult">Difficult</option>
          </select>
          <button
            type="submit"
            disabled={isGenerating || !topic.trim()}
            className="hand-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap"
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>{isGenerating ? 'Preparing...' : 'New Quiz'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-[#e3d2b0] bg-[#fbf3df] px-4 py-3 text-sm text-[#6b4f1b]">
          {error}
        </div>
      )}

      {/* Saved quizzes strip */}
      {quizzes.length > 1 && (
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
          {quizzes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                onSelectQuiz(q);
                resetRun();
              }}
              className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium ${
                quiz?.id === q.id
                  ? 'border-[#5b4b7d] bg-[#ebe5f5] text-[#3d2f5a]'
                  : 'border-[#dfd6c5] bg-[#fffdf9] text-[#5c554c] hover:bg-[#f4efe4]'
              }`}
            >
              {q.title}
            </button>
          ))}
        </div>
      )}

      {/* Worksheet area */}
      {quiz && !finished && currentQ && (
        <section className="paper-sheet paper-ruled mt-7 p-6 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dccb] pb-4 text-xs text-[#787066]">
            <span>
              {quiz.title}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {quiz.difficulty.charAt(0).toUpperCase() + quiz.difficulty.slice(1)}
            </span>
            <span className="font-mono-math tabular-nums">
              Question {step + 1} / {totalQ}
            </span>
          </div>

          <p className="mt-5 text-xs font-medium text-[#625085]">
            {currentQ.type === 'mcq'
              ? 'Multiple choice'
              : currentQ.type === 'truefalse'
                ? 'True or false'
                : 'Short answer'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {currentQ.topicTag}
          </p>

          <h2 className="mt-2 text-xl font-semibold leading-snug text-[#2e2a25] sm:text-[22px]">
            {currentQ.question}
          </h2>

          {/* Answer input area */}
          <div className="mt-6 space-y-2.5">
            {currentQ.type === 'short' ? (
              <input
                type="text"
                disabled={Boolean(submittedCurrent)}
                value={selectedAnswer}
                onChange={(e) => setSelectedAnswer(e.target.value)}
                placeholder="Write your short answer here..."
                className="sketch-input w-full px-4 py-3 text-[15px]"
              />
            ) : (
              (currentQ.options || (currentQ.type === 'truefalse' ? ['True', 'False'] : [])).map(
                (opt) => {
                  const chosen = selectedAnswer === opt;
                  const isCorrectOpt =
                    submittedCurrent && opt.toLowerCase() === currentQ.correctAnswer.toLowerCase();
                  const isWrongChoice = submittedCurrent && chosen && !submittedCurrent.isCorrect;

                  let style = 'border-[#d8cdba] bg-[#fffdf9] hover:border-[#9f8cbe] hover:bg-[#f7f3fc]';
                  if (chosen && !submittedCurrent) {
                    style = 'border-[#5b4b7d] bg-[#ebe5f5] text-[#2e2248]';
                  } else if (isCorrectOpt) {
                    style = 'border-[#4a7051] bg-[#e4f0e5] text-[#2a4930]';
                  } else if (isWrongChoice) {
                    style = 'border-[#9e4c5e] bg-[#f8e1e6] text-[#6d2d3b]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(submittedCurrent)}
                      onClick={() => setSelectedAnswer(opt)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border-[1.5px] px-4 py-3.5 text-left text-[15px] transition-colors ${style}`}
                    >
                      <span>{opt}</span>
                      {submittedCurrent && isCorrectOpt && (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#4a7051]" />
                      )}
                      {submittedCurrent && isWrongChoice && (
                        <XCircle className="h-4.5 w-4.5 shrink-0 text-[#9e4c5e]" />
                      )}
                    </button>
                  );
                },
              )
            )}
          </div>

          {/* Feedback after attempting */}
          {submittedCurrent && (
            <div
              className={`ink-fade-in mt-6 rounded-2xl border px-5 py-4 text-sm leading-relaxed ${
                submittedCurrent.isCorrect
                  ? 'border-[#b9d4bc] bg-[#edf6ee] text-[#2c4a31]'
                  : 'border-[#e4c2c9] bg-[#fbecf0] text-[#6b2f3d]'
              }`}
            >
              <p className="font-semibold">
                {submittedCurrent.isCorrect
                  ? 'Correct! Nice work.'
                  : `Not quite. Expected answer: ${currentQ.correctAnswer}`}
              </p>
              <p className="mt-1">{currentQ.explanation}</p>
            </div>
          )}

          {/* Action button */}
          <div className="mt-7 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetRun}
              className="text-xs text-[#787066] hover:text-[#2e2a25]"
            >
              Restart sheet
            </button>
            {!submittedCurrent ? (
              <button
                type="button"
                disabled={!selectedAnswer.trim()}
                onClick={handleSubmit}
                className="hand-btn-primary px-6 py-2.5 text-sm font-medium whitespace-nowrap"
              >
                Submit answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="hand-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium whitespace-nowrap"
              >
                <span>{step >= totalQ - 1 ? 'See my score' : 'Next question'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Results Summary */}
      {quiz && finished && (
        <section className="paper-sheet ink-fade-in mt-7 p-7 text-center sm:p-10">
          <p className="text-xs font-medium text-[#625085]">Worksheet Complete</p>
          <h2 className="font-hand mt-1 text-5xl font-bold text-[#2e2a25] tabular-nums">
            {finalScore} / {totalQ}
          </h2>
          <p className="mx-auto mt-2 max-w-[480px] text-sm text-[#5c554c]">
            {finalScore === totalQ
              ? 'Wonderful job! Every single concept clicked cleanly.'
              : 'Good effort! Reviewing the missed questions with a drawing usually makes them stick forever.'}
          </p>

          {weakTopics.length > 0 && (
            <div className="mx-auto mt-7 max-w-[540px] rounded-2xl border border-[#e3d9c5] bg-[#fffbf2] p-5 text-left">
              <p className="text-sm font-semibold text-[#2e2a25]">Topics worth revisiting</p>
              <div className="mt-3 space-y-2.5">
                {weakTopics.map((wt) => (
                  <div
                    key={wt}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee5d5] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <span className="text-sm text-[#4f4840]">{wt}</span>
                    <button
                      type="button"
                      onClick={() => onLearnWeakTopic(`${quiz.topic}: ${wt}`)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b4b7d] underline underline-offset-4 hover:text-[#3d2f5a]"
                    >
                      <Presentation className="h-3.5 w-3.5" />
                      <span>Learn with drawing</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetRun}
              className="hand-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Try again</span>
            </button>
            <button
              type="button"
              onClick={() => onLearnWeakTopic(quiz.topic)}
              className="hand-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap"
            >
              <Presentation className="h-4 w-4" />
              <span>Review full lesson</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
