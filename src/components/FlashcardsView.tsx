import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Check,
  RotateCw,
  Loader2,
  Bookmark,
  Plus,
} from 'lucide-react';
import type { Flashcard, FlashcardDeck } from '../types';

interface FlashcardsViewProps {
  decks: FlashcardDeck[];
  activeDeck: FlashcardDeck | null;
  isGenerating: boolean;
  error: string | null;
  onSelectDeck: (deck: FlashcardDeck) => void;
  onGenerateDeck: (topic: string) => void;
  onUpdateDeck: (deck: FlashcardDeck) => void;
}

export default function FlashcardsView({
  decks,
  activeDeck,
  isGenerating,
  error,
  onSelectDeck,
  onGenerateDeck,
  onUpdateDeck,
}: FlashcardsViewProps) {
  const [topic, setTopic] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const deck = activeDeck || decks[0] || null;

  const visibleCards = useMemo<Flashcard[]>(() => {
    if (!deck) return [];
    let list = [...deck.cards];
    if (order && order.length === list.length) {
      const map = new Map(list.map((c) => [c.id, c]));
      list = order.map((id) => map.get(id)).filter((c): c is Flashcard => Boolean(c));
    }
    if (reviewOnly) {
      return list.filter((c) => c.status === 'revise');
    }
    return list;
  }, [deck, order, reviewOnly]);

  const safeIdx = visibleCards.length > 0 ? Math.min(index, visibleCards.length - 1) : 0;
  const current = visibleCards[safeIdx] || null;

  const knownCount = deck ? deck.cards.filter((c) => c.status === 'known').length : 0;
  const reviseCount = deck ? deck.cards.filter((c) => c.status === 'revise').length : 0;

  const handleMarkStatus = (status: 'known' | 'revise') => {
    if (!deck || !current) return;
    const updated: FlashcardDeck = {
      ...deck,
      cards: deck.cards.map((c) => (c.id === current.id ? { ...c, status } : c)),
    };
    onUpdateDeck(updated);
    setFlipped(false);
    if (safeIdx < visibleCards.length - 1) {
      setIndex(safeIdx + 1);
    }
  };

  const handleShuffle = () => {
    if (!deck) return;
    const ids = deck.cards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setOrder(ids);
    setIndex(0);
    setFlipped(false);
  };

  const handleSave = () => {
    if (!deck) return;
    onUpdateDeck(deck);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 pt-8 pb-20 sm:px-6">
      <div className="text-center">
        <h1 className="font-hand text-4xl font-bold text-[#2e2a25] sm:text-5xl">
          Handmade Paper Flashcards
        </h1>
        <p className="mt-2 text-[15.5px] text-[#5c554c]">
          Flip through study cards, mark what you know, and keep tricky concepts for gentle revision.
        </p>
      </div>

      {/* Create new deck */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (topic.trim()) {
            onGenerateDeck(topic.trim());
            setTopic('');
            setOrder(null);
            setIndex(0);
            setFlipped(false);
            setReviewOnly(false);
          }
        }}
        className="sketch-input mt-7 flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Generate a fresh deck for any topic (e.g. Photosynthesis, Python Lists)..."
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-[#2e2a25] placeholder:text-[#8e8477] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isGenerating || !topic.trim()}
          className="hand-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          <span>{isGenerating ? 'Creating...' : 'Create Deck'}</span>
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-[#e3d2b0] bg-[#fbf3df] px-4 py-3 text-sm text-[#6b4f1b]">
          {error}
        </div>
      )}

      {/* Deck selector strip */}
      {decks.length > 1 && (
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {decks.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                onSelectDeck(d);
                setIndex(0);
                setFlipped(false);
                setOrder(null);
                setReviewOnly(false);
              }}
              className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                deck?.id === d.id
                  ? 'border-[#5b4b7d] bg-[#ebe5f5] text-[#3d2f5a]'
                  : 'border-[#dfd6c5] bg-[#fffdf9] text-[#5c554c] hover:bg-[#f4efe4]'
              }`}
            >
              {d.title}
            </button>
          ))}
        </div>
      )}

      {/* Active Flashcard Stage */}
      {deck && (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-hand text-3xl font-bold leading-none text-[#2e2a25]">
                {deck.title}
              </h2>
              <p className="mt-1 text-xs text-[#787066] tabular-nums">
                {knownCount} known
                <span className="mx-1.5" aria-hidden="true">·</span>
                {reviseCount} to revise
                <span className="mx-1.5" aria-hidden="true">·</span>
                {deck.cards.length} total cards
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-[#f1eadc] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setReviewOnly(false);
                    setIndex(0);
                    setFlipped(false);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    !reviewOnly ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm' : 'text-[#6d655b]'
                  }`}
                >
                  All cards
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReviewOnly(true);
                    setIndex(0);
                    setFlipped(false);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    reviewOnly ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm' : 'text-[#6d655b]'
                  }`}
                >
                  Revise ({reviseCount})
                </button>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="hand-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="hand-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>{savedToast ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>

          {current ? (
            <>
              <div
                className="flashcard-stage cursor-pointer"
                onClick={() => setFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                aria-label="Flip flashcard"
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
              >
                <div className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
                  {/* Front of handmade card */}
                  <div className="flashcard-face paper-sheet flex flex-col justify-between p-7 sm:p-10">
                    <div className="flex items-center justify-between text-xs text-[#787066]">
                      <span>{current.concept}</span>
                      <span className="tabular-nums">
                        Card {safeIdx + 1} of {visibleCards.length}
                      </span>
                    </div>
                    <div className="my-6 text-center">
                      <p className="font-hand text-[clamp(1.9rem,3.6vw,2.65rem)] font-bold leading-snug text-[#2e2a25]">
                        {current.front}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#8a8073]">
                      <span>
                        {current.status === 'known'
                          ? 'Marked: I know this'
                          : current.status === 'revise'
                            ? 'Marked: Needs revision'
                            : 'Tap card to reveal answer'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#625085]">
                        <RotateCw className="h-3.5 w-3.5" />
                        Flip
                      </span>
                    </div>
                  </div>

                  {/* Back of handmade card */}
                  <div className="flashcard-face flashcard-back paper-sheet paper-ruled flex flex-col justify-between p-7 sm:p-10">
                    <div className="flex items-center justify-between text-xs text-[#625085]">
                      <span>Answer · {current.concept}</span>
                      <span className="tabular-nums">
                        Card {safeIdx + 1} of {visibleCards.length}
                      </span>
                    </div>
                    <div className="my-5 text-center">
                      <p className="text-xl font-semibold leading-relaxed text-[#2e2a25]">
                        {current.back}
                      </p>
                      {current.explanation && (
                        <p className="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-[#5c554c]">
                          {current.explanation}
                        </p>
                      )}
                    </div>
                    <p className="text-center text-xs text-[#8a8073]">Tap to flip back</p>
                  </div>
                </div>
              </div>

              {/* Card actions */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => {
                    setIndex(Math.max(0, safeIdx - 1));
                    setFlipped(false);
                  }}
                  className="hand-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium whitespace-nowrap"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMarkStatus('revise')}
                    className="hand-btn-secondary border-[#e5c9ba] bg-[#fdf3ec] px-4 py-2 text-sm font-medium text-[#8d472e] whitespace-nowrap hover:bg-[#f9e8df]"
                  >
                    I need to revise
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkStatus('known')}
                    className="hand-btn-primary inline-flex items-center gap-1.5 bg-[#4a7051] border-[#3c5c42] px-4 py-2 text-sm font-medium whitespace-nowrap hover:bg-[#3e5f44]"
                  >
                    <Check className="h-4 w-4" />
                    <span>I know this</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={safeIdx >= visibleCards.length - 1}
                  onClick={() => {
                    setIndex(Math.min(visibleCards.length - 1, safeIdx + 1));
                    setFlipped(false);
                  }}
                  className="hand-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium whitespace-nowrap"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="paper-sheet p-10 text-center">
              <p className="font-hand text-3xl font-bold text-[#2e2a25]">
                All caught up!
              </p>
              <p className="mt-2 text-sm text-[#6b6358]">
                No cards are currently marked for revision. Switch back to all cards to review anytime.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
