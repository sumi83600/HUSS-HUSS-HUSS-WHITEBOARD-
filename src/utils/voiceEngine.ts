import type { VoiceSettings } from '../types';

export interface VoiceOption {
  voice: SpeechSynthesisVoice;
  uri: string;
  name: string;
  lang: string;
  qualityScore: number;
  isRecommended: boolean;
  labelHint: string;
}

let activeRunToken = 0;
let activeTimer: number | null = null;
let keepAliveInterval: number | null = null;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/**
 * Cleanly convert academic text, symbols, and math notation into smooth,
 * pleasant spoken prose suitable for a calm teacher voice.
 */
export function prepareNarrationText(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // Strip markdown formatting and bracketed stage directions
  text = text
    .replace(/```[\s\S]*?```/g, ' this code example ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\[(.*?)\]/g, '$1')
    .replace(/[•·▪▸►→]+/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '');

  // Common formulas & scientific symbols
  const replacements: Array<[RegExp, string]> = [
    [/O\(log\s*n\)/gi, 'big O of log n'],
    [/O\(n\s*log\s*n\)/gi, 'big O of n log n'],
    [/O\(n\s*\^\s*2\)|O\(n²\)/gi, 'big O of n squared'],
    [/O\(n\)/gi, 'big O of n'],
    [/O\(1\)/gi, 'big O of 1'],
    [/\bCO₂\b|\bCO2\b/g, 'carbon dioxide'],
    [/\bH₂O\b|\bH2O\b/g, 'water'],
    [/\bO₂\b/g, 'oxygen'],
    [/\bC₆H₁₂O₆\b/g, 'glucose'],
    [/\bV\s*=\s*I\s*[×x*]\s*R\b/g, 'V equals I times R'],
    [/\s*→\s*|\s*->\s*/g, ' leads to '],
    [/\s*⇌\s*/g, ' balances with '],
    [/\s*≤\s*/g, ' is less than or equal to '],
    [/\s*≥\s*/g, ' is greater than or equal to '],
    [/\s*≠\s*/g, ' is not equal to '],
    [/\s*×\s*/g, ' times '],
    [/\s*÷\s*/g, ' divided by '],
    [/\s*=\s*/g, ' equals '],
    [/\s*<\s*/g, ' less than '],
    [/\s*>\s*/g, ' greater than '],
    [/Ω/g, ' ohms '],
    [/\b(\d+)\s*V\b/g, '$1 volts'],
    [/\b(\d+)\s*A\b/g, '$1 amps'],
    [/\be\.g\.,?/gi, 'for example,'],
    [/\bi\.e\.,?/gi, 'that is,'],
    [/\betc\./gi, 'and so on'],
    [/\bvs\.?\b/gi, 'versus'],
    [/\bapprox\.?\b/gi, 'approximately'],
    [/\s+&\s+/g, ' and '],
    [/\s*\/\s*/g, ' or '],
    [/[—–]{1,2}/g, ', '],
    [/\s{2,}/g, ' '],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text
    .replace(/\.{2,}/g, '.')
    .replace(/,{2,}/g, ',')
    .replace(/\s+([,.?!;:])/g, '$1')
    .trim();
}

/**
 * Splits narration into comfortable 1-sentence chunks so Chrome/Edge
 * SpeechSynthesis never silently cuts off after ~15 seconds.
 */
function splitIntoNaturalChunks(text: string): string[] {
  const cleaned = prepareNarrationText(text);
  if (!cleaned) return [];
  const rawParts = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];
  const chunks: string[] = [];

  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 185) {
      chunks.push(trimmed);
    } else {
      // Break extra-long sentences gently on commas or semicolons
      const subParts = trimmed.split(/(?<=[,;:])\s+/);
      let current = '';
      for (const s of subParts) {
        if ((current + ' ' + s).trim().length > 180 && current) {
          chunks.push(current.trim());
          current = s;
        } else {
          current = (current + ' ' + s).trim();
        }
      }
      if (current.trim()) chunks.push(current.trim());
    }
  }
  return chunks;
}

function scoreVoiceQuality(v: SpeechSynthesisVoice): { score: number; hint: string } {
  const n = v.name.toLowerCase();
  let score = 0;
  let hint = v.localService ? 'Device voice' : 'Online voice';

  // Prefer natural / neural / well-regarded calm teacher voices
  if (n.includes('natural') || n.includes('neural')) {
    score += 55;
    hint = 'Natural voice';
  }
  if (n.includes('online')) score += 18;
  if (n.includes('aria') || n.includes('jenny') || n.includes('ava') || n.includes('andrew') || n.includes('libby') || n.includes('sonia') || n.includes('neerja') || n.includes('swara') || n.includes('prabhat')) {
    score += 36;
    hint = 'Clear tutor voice';
  }
  if (n.includes('google us english') || n.includes('google uk english female') || n.includes('google uk english male') || n.includes('google हिन्दी')) {
    score += 34;
    hint = 'Smooth browser voice';
  }
  if (n.includes('samantha') || n.includes('karen') || n.includes('daniel') || n.includes('moira') || n.includes('tessa') || n.includes('rishi') || n.includes('lekha')) {
    score += 30;
    hint = 'Smooth system voice';
  }
  if (n.includes('enhanced') || n.includes('premium')) {
    score += 24;
    hint = 'Enhanced voice';
  }
  // Gently demote older robotic voices when better options exist
  if (n.includes('espeak') || n.includes('albert') || n.includes('fred') || n.includes('zarvox') || n.includes('bells') || n.includes('trinoids') || n.includes('boing')) {
    score -= 50;
    hint = 'Basic voice';
  }
  if (!v.localService) score += 6;

  return { score, hint };
}

export function getAvailableVoices(): VoiceOption[] {
  if (!isSpeechSupported()) return [];
  const rawVoices = window.speechSynthesis.getVoices() || [];
  const mapped = rawVoices.map((v) => {
    const { score, hint } = scoreVoiceQuality(v);
    return {
      voice: v,
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      qualityScore: score,
      isRecommended: false,
      labelHint: hint,
    };
  });

  mapped.sort((a, b) => b.qualityScore - a.qualityScore || a.name.localeCompare(b.name));

  // Mark top English and top Hindi voice as recommended
  const topEn = mapped.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (topEn && topEn.qualityScore >= 0) topEn.isRecommended = true;
  const topHi = mapped.find((v) => v.lang.toLowerCase().startsWith('hi'));
  if (topHi && topHi.qualityScore >= 0) topHi.isRecommended = true;

  return mapped;
}

export function pickBestVoice(
  options: VoiceOption[],
  settings: VoiceSettings,
): { option: VoiceOption | null; fallbackNotice?: string } {
  if (!options.length) {
    return {
      option: null,
      fallbackNotice: 'No browser voices were detected on this device. You can still learn comfortably in text-only mode.',
    };
  }

  // Respect explicit user choice if still installed
  if (settings.voiceURI) {
    const exact = options.find((v) => v.uri === settings.voiceURI);
    if (exact) return { option: exact };
  }

  if (settings.preferredLang === 'hi') {
    const hiVoice = options.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (hiVoice) return { option: hiVoice };
    const enIn = options.find((v) => v.lang.toLowerCase() === 'en-in');
    return {
      option: enIn || options[0],
      fallbackNotice: 'No Hindi voice is installed on this browser, so the clearest available voice is being used instead.',
    };
  }

  if (settings.preferredLang === 'en') {
    const enVoices = options.filter((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoices.length > 0) return { option: enVoices[0] };
    return {
      option: options[0],
      fallbackNotice: 'No English voice is installed on this browser. Using the closest available voice.',
    };
  }

  return { option: options[0] };
}

function clearTimers(): void {
  if (activeTimer !== null) {
    window.clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (keepAliveInterval !== null) {
    window.clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }
}

export function stopNarration(): void {
  activeRunToken += 1;
  clearTimers();
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser quirks
    }
  }
}

export function pauseNarration(): void {
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.pause();
    } catch {
      // Ignore
    }
  }
}

export function resumeNarration(): void {
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore
    }
  }
}

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onChunk?: (index: number, total: number) => void;
}

/**
 * Speak text sequentially sentence-by-sentence with gentle pauses and
 * guaranteed cancellation of any prior narration (zero overlapping voices).
 */
export function speakTeacherText(
  text: string,
  settings: VoiceSettings,
  playbackSpeed = 1,
  callbacks: SpeakCallbacks = {},
): void {
  stopNarration();

  if (!settings.enabled || settings.textOnly) {
    return;
  }
  if (!isSpeechSupported()) {
    callbacks.onError?.('Voice narration is not supported in this browser. Text explanations remain available.');
    return;
  }

  const chunks = splitIntoNaturalChunks(text);
  if (!chunks.length) {
    callbacks.onEnd?.();
    return;
  }

  const token = activeRunToken;
  const voices = getAvailableVoices();
  const { option } = pickBestVoice(voices, settings);

  // Map lesson speed (0.5x, 1x, 1.5x, 2x) to comfortable human speech rate
  const speedMap: Record<number, number> = {
    0.5: 0.72,
    1: settings.rate || 0.94,
    1.5: 1.18,
    2: 1.38,
  };
  const resolvedRate = Math.min(1.6, Math.max(0.6, speedMap[playbackSpeed] ?? settings.rate * playbackSpeed));

  // Keep Chromium from randomly freezing long utterances
  keepAliveInterval = window.setInterval(() => {
    if (token !== activeRunToken || !isSpeechSupported()) {
      clearTimers();
      return;
    }
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore
    }
  }, 8000);

  let idx = 0;
  let started = false;

  const speakNext = () => {
    if (token !== activeRunToken) return;
    if (idx >= chunks.length) {
      clearTimers();
      callbacks.onEnd?.();
      return;
    }

    const sentence = chunks[idx];
    const utterance = new SpeechSynthesisUtterance(sentence);
    if (option?.voice) {
      utterance.voice = option.voice;
      utterance.lang = option.lang;
    } else {
      utterance.lang = settings.preferredLang === 'hi' ? 'hi-IN' : 'en-US';
    }
    utterance.rate = resolvedRate;
    utterance.pitch = Math.min(1.15, Math.max(0.85, settings.pitch || 1.0));
    utterance.volume = 1;

    utterance.onstart = () => {
      if (token !== activeRunToken) return;
      if (!started) {
        started = true;
        callbacks.onStart?.();
      }
      callbacks.onChunk?.(idx, chunks.length);
    };

    utterance.onend = () => {
      if (token !== activeRunToken) return;
      idx += 1;
      if (idx >= chunks.length) {
        clearTimers();
        callbacks.onEnd?.();
      } else {
        // Brief natural teacher breath pause between sentences
        const pauseMs = Math.max(120, Math.round(240 / Math.max(0.75, playbackSpeed)));
        activeTimer = window.setTimeout(speakNext, pauseMs);
      }
    };

    utterance.onerror = (event) => {
      if (token !== activeRunToken) return;
      // Ignore harmless cancellation interrupts triggered by user controls
      if (event.error === 'interrupted' || event.error === 'canceled') {
        return;
      }
      clearTimers();
      callbacks.onError?.('Could not play voice on this device. You can keep learning with on-screen notes.');
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      clearTimers();
      callbacks.onError?.('Voice playback is temporarily unavailable on this browser.');
    }
  };

  // Tiny delay after cancel() prevents WebKit/Chrome race drops
  activeTimer = window.setTimeout(speakNext, 60);
}
