import { useEffect, useState } from 'react';
import { Volume2, VolumeX, Play, Square, X } from 'lucide-react';
import type { VoiceSettings } from '../types';
import {
  getAvailableVoices,
  isSpeechSupported,
  pickBestVoice,
  speakTeacherText,
  stopNarration,
  type VoiceOption,
} from '../utils/voiceEngine';

interface VoiceSettingsPanelProps {
  settings: VoiceSettings;
  onChange: (next: VoiceSettings) => void;
  onClose: () => void;
}

export default function VoiceSettingsPanel({
  settings,
  onChange,
  onClose,
}: VoiceSettingsPanelProps) {
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const supported = isSpeechSupported();

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(getAvailableVoices());
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
    };
  }, [supported]);

  const { option: resolvedOption, fallbackNotice } = pickBestVoice(voices, settings);

  const filteredVoices =
    settings.preferredLang === 'en'
      ? voices.filter((v) => v.lang.toLowerCase().startsWith('en')).concat(
          voices.filter((v) => !v.lang.toLowerCase().startsWith('en')).slice(0, 6),
        )
      : settings.preferredLang === 'hi'
        ? voices.filter((v) => v.lang.toLowerCase().startsWith('hi') || v.lang.toLowerCase() === 'en-in').concat(
            voices.filter((v) => !v.lang.toLowerCase().startsWith('hi') && v.lang.toLowerCase() !== 'en-in').slice(0, 6),
          )
        : voices;

  const handlePreview = () => {
    if (previewing) {
      stopNarration();
      setPreviewing(false);
      return;
    }
    const sample =
      settings.preferredLang === 'hi'
        ? 'Namaste! Aaj hum milkar is topic ko ek simple drawing ke saath samjhenge.'
        : 'Hello! Let us explore this idea together calmly, one sketch at a time.';
    setPreviewing(true);
    speakTeacherText(sample, { ...settings, enabled: true, textOnly: false }, 1, {
      onEnd: () => setPreviewing(false),
      onError: () => setPreviewing(false),
    });
  };

  return (
    <div
      className="paper-sheet ink-fade-in p-6"
      role="dialog"
      aria-label="Voice narration settings"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#e8dfd0] pb-4">
        <div>
          <h3 className="font-hand text-3xl font-bold leading-none text-[#2e2a25]">
            Teacher Voice Settings
          </h3>
          <p className="mt-1.5 text-sm text-[#6b6358]">
            Uses your device&apos;s free built-in voices. Pick the one that feels calmest to study with.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="hand-btn-secondary flex h-9 w-9 shrink-0 items-center justify-center"
          aria-label="Close voice settings"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!supported ? (
        <div className="mt-4 rounded-xl bg-[#f8eed8] p-4 text-sm text-[#6a4b15]">
          Your browser does not support built-in SpeechSynthesis. Lessons remain fully readable in text-only mode.
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Voice on / text-only toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#2e2a25]">
              {settings.enabled && !settings.textOnly ? (
                <Volume2 className="h-4 w-4 text-[#625085]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#787066]" />
              )}
              <span>Voice narration</span>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#f2ebdc] p-1">
              <button
                type="button"
                onClick={() => onChange({ ...settings, enabled: true, textOnly: false })}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  settings.enabled && !settings.textOnly
                    ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                    : 'text-[#6b6358] hover:text-[#2e2a25]'
                }`}
              >
                Voice on
              </button>
              <button
                type="button"
                onClick={() => {
                  stopNarration();
                  onChange({ ...settings, enabled: false, textOnly: true });
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  !settings.enabled || settings.textOnly
                    ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                    : 'text-[#6b6358] hover:text-[#2e2a25]'
                }`}
              >
                Text only
              </button>
            </div>
          </div>

          {/* Language selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-sm font-medium text-[#2e2a25]">Preferred language</label>
            <div className="flex items-center gap-1 rounded-xl bg-[#f2ebdc] p-1">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'Hindi / Hinglish'],
                  ['auto', 'All voices'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChange({ ...settings, preferredLang: code, voiceURI: '' })}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    settings.preferredLang === code
                      ? 'bg-[#fffdf9] text-[#2e2a25] shadow-sm'
                      : 'text-[#6b6358] hover:text-[#2e2a25]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Installed voice dropdown */}
          <div>
            <label htmlFor="voice-select" className="block text-sm font-medium text-[#2e2a25]">
              Installed device voice
            </label>
            <select
              id="voice-select"
              value={settings.voiceURI || resolvedOption?.uri || ''}
              onChange={(e) => onChange({ ...settings, voiceURI: e.target.value })}
              className="mt-2 w-full rounded-xl border-[1.5px] border-[#cdc0ab] bg-[#fffdf9] px-3.5 py-2.5 text-sm text-[#2e2a25]"
            >
              {filteredVoices.length === 0 && <option value="">No voices installed on this browser</option>}
              {filteredVoices.map((v) => (
                <option key={v.uri} value={v.uri}>
                  {v.name} ({v.lang}) — {v.isRecommended ? 'Recommended · ' : ''}
                  {v.labelHint}
                </option>
              ))}
            </select>
            {fallbackNotice && (
              <p className="mt-2 text-xs text-[#8f6824]">{fallbackNotice}</p>
            )}
            <p className="mt-1.5 text-xs text-[#787066]">
              Tip: Microsoft Edge and Chrome on desktop usually include warmer built-in voices. Voice quality depends on what your device provides.
            </p>
          </div>

          {/* Pace & tone sliders */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="voice-rate" className="font-medium text-[#2e2a25]">
                  Speaking pace
                </label>
                <span className="font-mono-math text-xs text-[#6b6358] tabular-nums">
                  {settings.rate.toFixed(2)}×
                </span>
              </div>
              <input
                id="voice-rate"
                type="range"
                min="0.72"
                max="1.25"
                step="0.02"
                value={settings.rate}
                onChange={(e) => onChange({ ...settings, rate: Number(e.target.value) })}
                className="mt-2 w-full accent-[#625085]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="voice-pitch" className="font-medium text-[#2e2a25]">
                  Voice warmth (pitch)
                </label>
                <span className="font-mono-math text-xs text-[#6b6358] tabular-nums">
                  {settings.pitch.toFixed(2)}
                </span>
              </div>
              <input
                id="voice-pitch"
                type="range"
                min="0.88"
                max="1.12"
                step="0.02"
                value={settings.pitch}
                onChange={(e) => onChange({ ...settings, pitch: Number(e.target.value) })}
                className="mt-2 w-full accent-[#625085]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handlePreview}
              className="hand-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap"
            >
              {previewing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{previewing ? 'Stop preview' : 'Preview voice'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="hand-btn-primary px-5 py-2 text-sm font-medium whitespace-nowrap"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
