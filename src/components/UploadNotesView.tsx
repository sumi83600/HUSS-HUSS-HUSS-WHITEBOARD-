import { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Loader2,
  Presentation,
  Layers,
  CheckSquare,
  BookOpen,
  ListChecks,
  Search,
  Bookmark,
  Trash2,
} from 'lucide-react';
import type { UploadedStudyDoc } from '../types';
import { extractStudyFile } from '../utils/fileExtractor';
import { runDocActionApi, type DocStudyResult } from '../utils/api';

interface UploadNotesViewProps {
  savedDocs: UploadedStudyDoc[];
  onSaveDoc: (doc: UploadedStudyDoc) => void;
  onDeleteDoc: (id: string) => void;
  onTeachDocWithWhiteboard: (doc: UploadedStudyDoc, chapterFocus?: string) => void;
  onGenerateFlashcardsFromDoc: (doc: UploadedStudyDoc) => void;
  onGenerateQuizFromDoc: (doc: UploadedStudyDoc) => void;
  onSaveStudyNote: (title: string, content: string) => void;
  isBusyLesson: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadNotesView({
  savedDocs,
  onSaveDoc,
  onDeleteDoc,
  onTeachDocWithWhiteboard,
  onGenerateFlashcardsFromDoc,
  onGenerateQuizFromDoc,
  onSaveStudyNote,
  isBusyLesson,
}: UploadNotesViewProps) {
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<UploadedStudyDoc | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [chapterInput, setChapterInput] = useState('');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [result, setResult] = useState<DocStudyResult | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setResult(null);
    setExtracting(true);
    const outcome = await extractStudyFile(file);
    setExtracting(false);
    if (!outcome.ok || !outcome.doc) {
      setError(outcome.error || 'Could not read this file.');
      return;
    }
    setActiveDoc(outcome.doc);
    onSaveDoc(outcome.doc);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleRunAction = async (
    action: 'explain' | 'topic' | 'summarize' | 'words' | 'revision' | 'chapters',
    focusTopic?: string,
  ) => {
    if (!activeDoc) return;
    if (!activeDoc.textContent && !activeDoc.base64Data) {
      setError('This saved file entry is too large to keep locally. Please re-upload the original file to analyze it again.');
      return;
    }
    setError(null);
    setSavedNotice(false);
    setLoadingAction(action);
    try {
      const data = await runDocActionApi({ action, focusTopic, doc: activeDoc });
      setResult(data);
      if (data.chapters && data.chapters.length > 0 && !activeDoc.chapters?.length) {
        const updated = { ...activeDoc, chapters: data.chapters };
        setActiveDoc(updated);
        onSaveDoc(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze this document right now.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSaveResultAsNote = () => {
    if (!result || !activeDoc) return;
    const body = [
      result.summary,
      ...result.sections.map(
        (s) => `${s.title}\n${s.content}${s.keyPoints.length ? '\n- ' + s.keyPoints.join('\n- ') : ''}`,
      ),
    ].join('\n\n');
    onSaveStudyNote(`${result.heading} (${activeDoc.name})`, body);
    setSavedNotice(true);
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 pt-8 pb-20 sm:px-6">
      <div className="text-center">
        <h1 className="font-hand text-4xl font-bold text-[#2e2a25] sm:text-5xl">
          Learn from Your Notes
        </h1>
        <p className="mt-2 text-[15.5px] text-[#5c554c]">
          Upload PDFs, Word documents, text notes, or photos of handwritten pages.
        </p>
      </div>

      {/* Dropzone paper sheet */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`paper-sheet mt-8 p-8 text-center transition-colors sm:p-12 ${
          dragging ? 'border-[#625085] bg-[#f4effa]' : ''
        }`}
      >
        <div className="mx-auto w-44 overflow-hidden rounded-xl">
          <img
            src="/src/assets/images/action_upload_notes_1798541550535.jpg"
            alt="Stack of study notebooks and pencil"
            referrerPolicy="no-referrer"
            className="h-auto w-full mix-blend-multiply"
          />
        </div>

        <h2 className="font-hand mt-3 text-3xl font-bold text-[#2e2a25]">
          Drop your notes here, and let&apos;s learn together!
        </h2>
        <p className="mt-1.5 text-sm text-[#6b6358]">
          Supports PDF, DOCX, TXT, Markdown, and clear note images (PNG, JPEG, WebP) up to 7.5 MB.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md,.markdown,.csv,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
            e.target.value = '';
          }}
        />

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            disabled={extracting}
            onClick={() => fileInputRef.current?.click()}
            className="hand-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-medium whitespace-nowrap"
          >
            {extracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Reading file...</span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                <span>Choose a file</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mx-auto mt-5 max-w-[600px] rounded-xl border border-[#e3c7cd] bg-[#f8e1e6] px-4 py-3 text-left text-sm text-[#7d3848]">
            {error}
          </div>
        )}
      </div>

      {/* Ready state: 9 Study Actions */}
      {activeDoc && (
        <section className="paper-sheet ink-fade-in mt-8 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e5dccb] pb-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4a7051]">
                Your file is ready. What would you like to learn?
              </p>
              <h2 className="font-hand mt-1 truncate text-3xl font-bold text-[#2e2a25]">
                {activeDoc.name}
              </h2>
              <p className="mt-1 text-xs text-[#787066]">
                {activeDoc.kind.toUpperCase()}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {formatBytes(activeDoc.sizeBytes)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveDoc(null);
                setResult(null);
              }}
              className="hand-btn-secondary px-3.5 py-1.5 text-xs font-medium whitespace-nowrap"
            >
              Choose another file
            </button>
          </div>

          <p className="mt-4 rounded-xl bg-[#f7f2e8] px-4 py-3 text-xs leading-relaxed text-[#5c554c]">
            {activeDoc.extractedPreview}
          </p>

          {/* Main study actions */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              disabled={isBusyLesson || Boolean(loadingAction)}
              onClick={() => onTeachDocWithWhiteboard(activeDoc)}
              className="hand-btn-primary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              {isBusyLesson ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Presentation className="h-4 w-4 shrink-0" />}
              <span>Teach through drawing animation</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleRunAction('explain')}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#625085]" />
              <span>Explain the whole document</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => onGenerateFlashcardsFromDoc(activeDoc)}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <Layers className="h-4 w-4 shrink-0 text-[#3f6f8f]" />
              <span>Generate flashcards</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => onGenerateQuizFromDoc(activeDoc)}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <CheckSquare className="h-4 w-4 shrink-0 text-[#4a7051]" />
              <span>Create a quiz</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleRunAction('summarize')}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <FileText className="h-4 w-4 shrink-0 text-[#a95d40]" />
              <span>Summarize for exams</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleRunAction('words')}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <Search className="h-4 w-4 shrink-0 text-[#8f6824]" />
              <span>Explain difficult words</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleRunAction('revision')}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium"
            >
              <ListChecks className="h-4 w-4 shrink-0 text-[#625085]" />
              <span>Create revision notes</span>
            </button>

            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleRunAction('chapters')}
              className="hand-btn-secondary flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium sm:col-span-2"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#4a7051]" />
              <span>Find chapters &amp; teach one chapter at a time</span>
            </button>
          </div>

          {/* Specific topic or chapter input */}
          <div className="mt-6 grid gap-4 border-t border-[#e5dccb] pt-5 sm:grid-cols-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (topicInput.trim()) handleRunAction('topic', topicInput.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Explain a specific topic in this file..."
                className="sketch-input min-w-0 flex-1 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={!topicInput.trim() || Boolean(loadingAction)}
                className="hand-btn-secondary shrink-0 px-4 py-2 text-xs font-medium whitespace-nowrap"
              >
                Explain
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (chapterInput.trim()) onTeachDocWithWhiteboard(activeDoc, chapterInput.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chapterInput}
                onChange={(e) => setChapterInput(e.target.value)}
                placeholder="Chapter name to draw on whiteboard..."
                className="sketch-input min-w-0 flex-1 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={!chapterInput.trim() || isBusyLesson}
                className="hand-btn-secondary shrink-0 px-4 py-2 text-xs font-medium whitespace-nowrap"
              >
                Draw chapter
              </button>
            </form>
          </div>

          {/* Detected chapters clickable list */}
          {activeDoc.chapters && activeDoc.chapters.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-medium text-[#787066]">
                Chapters found — click any chapter to teach it on the whiteboard:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {activeDoc.chapters.map((ch, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={isBusyLesson}
                    onClick={() => onTeachDocWithWhiteboard(activeDoc, ch)}
                    className="rounded-lg border border-[#d8cdba] bg-[#faf5ec] px-3 py-1.5 text-xs font-medium text-[#3c352d] hover:bg-[#efeaf7]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loadingAction && (
            <div className="mt-6 flex items-center gap-2.5 text-sm text-[#5b4b7d]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Reading your notes carefully and preparing your study sheet...</span>
            </div>
          )}

          {result && !loadingAction && (
            <div className="paper-note paper-ruled mt-6 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e5dccb] pb-3">
                <h3 className="font-hand text-3xl font-bold text-[#2e2a25]">{result.heading}</h3>
                <button
                  type="button"
                  onClick={handleSaveResultAsNote}
                  className="hand-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium whitespace-nowrap"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{savedNotice ? 'Saved to Notebook' : 'Save to Notebook'}</span>
                </button>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-[#38332d]">{result.summary}</p>
              <div className="mt-5 space-y-5">
                {result.sections.map((sec, i) => (
                  <div key={i}>
                    <h4 className="text-[16px] font-semibold text-[#2e2a25]">{sec.title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-[#4f4840]">{sec.content}</p>
                    {sec.keyPoints && sec.keyPoints.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#5c554c]">
                        {sec.keyPoints.map((kp, j) => (
                          <li key={j}>{kp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Previously uploaded study files */}
      {savedDocs.length > 0 && (
        <section className="mt-12">
          <h2 className="font-hand text-3xl font-bold text-[#2e2a25]">Uploaded Study Files</h2>
          <div className="mt-3 divide-y divide-[#e6ddd0]">
            {savedDocs.map((doc) => (
              <div
                key={doc.id}
                className="notebook-row flex items-center justify-between gap-4 px-2 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveDoc(doc);
                    setResult(null);
                    setError(null);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[15px] font-medium text-[#2e2a25]">{doc.name}</p>
                  <p className="text-xs text-[#787066]">
                    {doc.kind.toUpperCase()}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {formatBytes(doc.sizeBytes)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeDoc?.id === doc.id) setActiveDoc(null);
                    onDeleteDoc(doc.id);
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#787066] hover:bg-[#f8e1e6] hover:text-[#994959]"
                  aria-label={`Remove ${doc.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
