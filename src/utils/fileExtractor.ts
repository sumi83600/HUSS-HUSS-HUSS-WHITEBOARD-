import mammoth from 'mammoth';
import type { UploadedStudyDoc } from '../types';

const MAX_BINARY_BYTES = 7.5 * 1024 * 1024; // 7.5 MB safe free-tier limit
const MAX_TEXT_BYTES = 2 * 1024 * 1024; // 2 MB plain text limit

export interface ExtractionOutcome {
  ok: boolean;
  doc?: UploadedStudyDoc;
  error?: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function detectSimpleChapters(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const chapters: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      /^(chapter|unit|section|module|topic|lecture)\s+\d+/i.test(trimmed) ||
      /^#{1,2}\s+\S+/.test(trimmed)
    ) {
      const clean = trimmed.replace(/^#+\s*/, '').slice(0, 80);
      if (clean && !chapters.includes(clean)) chapters.push(clean);
    }
    if (chapters.length >= 12) break;
  }
  return chapters;
}

export async function extractStudyFile(file: File): Promise<ExtractionOutcome> {
  const name = file.name || 'study-notes';
  const lower = name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (file.size === 0) {
    return { ok: false, error: 'This file appears to be empty. Please choose a file with readable study notes.' };
  }

  // Plain text / Markdown / CSV / JSON notes
  if (
    mime.startsWith('text/') ||
    /\.(txt|md|markdown|csv|log|notes)$/i.test(lower)
  ) {
    if (file.size > MAX_TEXT_BYTES) {
      return { ok: false, error: 'This text file is over 2 MB. Try splitting it into smaller chapter files.' };
    }
    try {
      const text = (await file.text()).trim();
      if (text.length < 15) {
        return { ok: false, error: 'This file has too little text to teach from. Please add fuller notes.' };
      }
      return {
        ok: true,
        doc: {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          mimeType: mime || 'text/plain',
          sizeBytes: file.size,
          kind: 'text',
          textContent: text,
          extractedPreview: text.slice(0, 420),
          chapters: detectSimpleChapters(text),
          uploadedAt: Date.now(),
        },
      };
    } catch {
      return { ok: false, error: 'Could not read text from this file. Please check that it is saved as UTF-8 text.' };
    }
  }

  // Word .docx extraction via mammoth
  if (
    lower.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    if (file.size > MAX_BINARY_BYTES) {
      return { ok: false, error: 'This DOCX file is larger than 7.5 MB. Please upload a smaller chapter file.' };
    }
    try {
      const buffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      const text = (result.value || '').trim();
      if (text.length < 20) {
        return {
          ok: false,
          error: 'No readable text was found inside this DOCX file. It may contain only scanned images — try uploading screenshots or a smaller PDF instead.',
        };
      }
      return {
        ok: true,
        doc: {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          sizeBytes: file.size,
          kind: 'text',
          textContent: text,
          extractedPreview: text.slice(0, 420),
          chapters: detectSimpleChapters(text),
          uploadedAt: Date.now(),
        },
      };
    } catch {
      return { ok: false, error: 'Could not open this DOCX file. Make sure it is a valid .docx document (not an older .doc file).' };
    }
  }

  // Legacy .doc warning
  if (lower.endsWith('.doc')) {
    return {
      ok: false,
      error: 'Older .doc files cannot be read directly in the browser. Please re-save it as .docx or .pdf and upload again.',
    };
  }

  // PDF (sent directly as multimodal document to server-side Gemini — supports both digital & scanned PDFs)
  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    if (file.size > MAX_BINARY_BYTES) {
      return { ok: false, error: 'This PDF is over 7.5 MB, which exceeds free-tier processing limits. Please upload a shorter chapter PDF.' };
    }
    try {
      const buffer = await file.arrayBuffer();
      const base64Data = arrayBufferToBase64(buffer);
      return {
        ok: true,
        doc: {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          mimeType: 'application/pdf',
          sizeBytes: file.size,
          kind: 'pdf',
          base64Data,
          extractedPreview: 'PDF ready for reading (works with typed notes and clear scanned pages).',
          uploadedAt: Date.now(),
        },
      };
    } catch {
      return { ok: false, error: 'Could not read this PDF file. Please try re-downloading or choosing another file.' };
    }
  }

  // Images (notes photos, textbook pages, diagrams)
  if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mime) || /\.(png|jpe?g|webp|gif)$/i.test(lower)) {
    if (file.size > MAX_BINARY_BYTES) {
      return { ok: false, error: 'This image is over 7.5 MB. Please crop or resize it before uploading.' };
    }
    try {
      const buffer = await file.arrayBuffer();
      const base64Data = arrayBufferToBase64(buffer);
      const resolvedMime = mime.startsWith('image/')
        ? mime
        : lower.endsWith('.png')
          ? 'image/png'
          : lower.endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg';
      return {
        ok: true,
        doc: {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          mimeType: resolvedMime,
          sizeBytes: file.size,
          kind: 'image',
          base64Data,
          extractedPreview: 'Image ready! The teacher can read handwriting, printed notes, or diagrams directly from this page.',
          uploadedAt: Date.now(),
        },
      };
    } catch {
      return { ok: false, error: 'Could not read this image file. Please try PNG or JPEG format.' };
    }
  }

  return {
    ok: false,
    error: 'This file type is not supported yet. Please upload a PDF, DOCX, TXT, Markdown, or note image (PNG/JPEG/WebP).',
  };
}
