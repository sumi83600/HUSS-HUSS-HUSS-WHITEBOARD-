import { useEffect, useMemo, useRef, useState } from 'react';
import rough from 'roughjs';
import type { DrawElement, InkColor, LessonScene, SketchIconName } from '../types';

const CANVAS_W = 1000;
const CANVAS_H = 580;

const INK_PALETTE: Record<InkColor, { stroke: string; fill: string; text: string }> = {
  pencil: { stroke: '#3c3630', fill: '#efe8da', text: '#2e2a25' },
  violet: { stroke: '#625085', fill: '#e8e0f5', text: '#4a3a6b' },
  blue: { stroke: '#3f6f8f', fill: '#dfeef8', text: '#2e5570' },
  peach: { stroke: '#b36143', fill: '#fae5d8', text: '#8d472e' },
  sage: { stroke: '#4a7051', fill: '#e0efe2', text: '#35543b' },
  amber: { stroke: '#9c7122', fill: '#f9eed3', text: '#755315' },
  rose: { stroke: '#9e4c5e', fill: '#f8e1e6', text: '#7d3848' },
};

const SKETCH_ICONS: Record<SketchIconName, string[]> = {
  sun: [
    'M 0 -16 C 9 -16 16 -9 16 0 C 16 9 9 16 0 16 C -9 16 -16 9 -16 0 C -16 -9 -9 -16 0 -16 Z',
    'M 0 -24 L 0 -31 M 0 24 L 0 31 M -24 0 L -31 0 M 24 0 L 31 0',
    'M -17 -17 L -22 -22 M 17 -17 L 22 -22 M -17 17 L -22 22 M 17 17 L 22 22',
  ],
  leaf: [
    'M -22 18 C -18 -8 2 -24 24 -22 C 22 4 6 20 -22 18 Z',
    'M -20 16 C -6 4 6 -6 18 -16',
    'M -4 2 L -10 -7 M 4 -4 L 11 -1',
  ],
  heart: [
    'M 0 22 C -24 4 -26 -16 -12 -20 C -4 -22 0 -14 0 -10 C 0 -14 4 -22 12 -20 C 26 -16 24 4 0 22 Z',
  ],
  bulb: [
    'M -12 8 C -20 0 -18 -18 -6 -24 C 6 -28 20 -18 18 -4 C 17 2 13 6 11 10 L -11 10 Z',
    'M -9 16 L 9 16 M -7 22 L 7 22 M 0 10 L 0 -4 M -5 -4 L 5 -4',
  ],
  star: [
    'M 0 -25 L 7 -8 L 25 -6 L 11 6 L 15 24 L 0 14 L -15 24 L -11 6 L -25 -6 L -7 -8 Z',
  ],
  atom: [
    'M -26 0 A 26 10 0 1 0 26 0 A 26 10 0 1 0 -26 0',
    'M -26 0 A 26 10 60 1 0 26 0 A 26 10 60 1 0 -26 0',
    'M -26 0 A 26 10 -60 1 0 26 0 A 26 10 -60 1 0 -26 0',
    'M -3 0 A 3 3 0 1 0 3 0 A 3 3 0 1 0 -3 0',
  ],
  bolt: ['M 4 -26 L -14 2 L -1 2 L -6 26 L 15 -4 L 2 -4 Z'],
  book: [
    'M -24 -16 C -14 -20 -4 -18 0 -12 C 4 -18 14 -20 24 -16 L 24 18 C 14 14 4 16 0 22 C -4 16 -14 14 -24 18 Z',
    'M 0 -12 L 0 22',
  ],
  drop: ['M 0 -24 C 14 -4 20 8 16 17 C 12 24 -12 24 -16 17 C -20 8 -14 -4 0 -24 Z'],
  clock: [
    'M -22 0 A 22 22 0 1 0 22 0 A 22 22 0 1 0 -22 0',
    'M 0 -13 L 0 0 L 10 6',
  ],
  globe: [
    'M -22 0 A 22 22 0 1 0 22 0 A 22 22 0 1 0 -22 0',
    'M -22 0 L 22 0',
    'M 0 -22 C 11 -10 11 10 0 22 C -11 10 -11 -10 0 -22 Z',
  ],
  code: [
    'M -10 -14 L -24 0 L -10 14',
    'M 10 -14 L 24 0 L 10 14',
    'M 5 -18 L -5 18',
  ],
};

function deterministicSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 99991) + 1;
}

function wrapLines(text: string, maxChars: number): string[] {
  const manual = text.split('\n');
  const lines: string[] = [];
  for (const part of manual) {
    const words = part.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length > maxChars && current) {
        lines.push(current.trim());
        current = w;
      } else {
        current = (current + ' ' + w).trim();
      }
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [text];
}

interface GeneratedShape {
  strokePaths: string[];
  fillPaths: string[];
  tipStart: { x: number; y: number };
  tipEnd: { x: number; y: number };
}

function buildRoughPaths(el: DrawElement, seed: number): GeneratedShape {
  const gen = rough.generator();
  const palette = INK_PALETTE[el.color || 'pencil'];
  const common = {
    seed,
    roughness: 1.35,
    bowing: 1.15,
    stroke: palette.stroke,
    strokeWidth: el.size === 'lg' ? 2.6 : 2.1,
    ...(el.dashed ? { strokeLineDash: [8, 7] } : {}),
  };

  const extract = (drawable: ReturnType<typeof gen.rectangle>): { strokePaths: string[]; fillPaths: string[] } => {
    const info = gen.toPaths(drawable);
    const strokePaths: string[] = [];
    const fillPaths: string[] = [];
    for (const p of info) {
      if (p.fill && p.fill !== 'none') {
        fillPaths.push(p.d);
      } else {
        strokePaths.push(p.d);
      }
    }
    return { strokePaths, fillPaths };
  };

  switch (el.kind) {
    case 'rect': {
      const w = el.w ?? 160;
      const h = el.h ?? 70;
      const d = gen.rectangle(el.x - w / 2, el.y - h / 2, w, h, {
        ...common,
        ...(el.fill ? { fill: palette.fill, fillStyle: 'solid' } : {}),
      });
      return {
        ...extract(d),
        tipStart: { x: el.x - w / 2, y: el.y - h / 2 },
        tipEnd: { x: el.x + w / 2, y: el.y + h / 2 },
      };
    }
    case 'circle': {
      const r = el.r ?? 42;
      const d = gen.circle(el.x, el.y, r * 2, {
        ...common,
        ...(el.fill ? { fill: palette.fill, fillStyle: 'solid' } : {}),
      });
      return {
        ...extract(d),
        tipStart: { x: el.x + r, y: el.y },
        tipEnd: { x: el.x, y: el.y - r },
      };
    }
    case 'ellipse': {
      const w = el.w ?? 170;
      const h = el.h ?? 90;
      const d = gen.ellipse(el.x, el.y, w, h, {
        ...common,
        ...(el.fill ? { fill: palette.fill, fillStyle: 'solid' } : {}),
      });
      return {
        ...extract(d),
        tipStart: { x: el.x + w / 2, y: el.y },
        tipEnd: { x: el.x, y: el.y - h / 2 },
      };
    }
    case 'diamond': {
      const r = el.r ?? 48;
      const pts: Array<[number, number]> = [
        [el.x, el.y - r],
        [el.x + r * 1.15, el.y],
        [el.x, el.y + r],
        [el.x - r * 1.15, el.y],
      ];
      const d = gen.polygon(pts, {
        ...common,
        ...(el.fill ? { fill: palette.fill, fillStyle: 'solid' } : {}),
      });
      return {
        ...extract(d),
        tipStart: { x: el.x, y: el.y - r },
        tipEnd: { x: el.x - r, y: el.y },
      };
    }
    case 'line':
    case 'underline': {
      const x2 = el.x2 ?? el.x + (el.w ?? 160);
      const y2 = el.y2 ?? el.y;
      const d = gen.line(el.x, el.y, x2, y2, {
        ...common,
        strokeWidth: el.kind === 'underline' ? 3.2 : common.strokeWidth,
      });
      return {
        ...extract(d),
        tipStart: { x: el.x, y: el.y },
        tipEnd: { x: x2, y: y2 },
      };
    }
    case 'arrow': {
      const x2 = el.x2 ?? el.x + 120;
      const y2 = el.y2 ?? el.y;
      const angle = Math.atan2(y2 - el.y, x2 - el.x);
      const headLen = 15;
      const a1x = x2 - headLen * Math.cos(angle - Math.PI / 6);
      const a1y = y2 - headLen * Math.sin(angle - Math.PI / 6);
      const a2x = x2 - headLen * Math.cos(angle + Math.PI / 6);
      const a2y = y2 - headLen * Math.sin(angle + Math.PI / 6);
      const shaft = extract(gen.line(el.x, el.y, x2, y2, common));
      const h1 = extract(gen.line(x2, y2, a1x, a1y, { ...common, strokeLineDash: undefined }));
      const h2 = extract(gen.line(x2, y2, a2x, a2y, { ...common, strokeLineDash: undefined }));
      return {
        strokePaths: [...shaft.strokePaths, ...h1.strokePaths, ...h2.strokePaths],
        fillPaths: [],
        tipStart: { x: el.x, y: el.y },
        tipEnd: { x: x2, y: y2 },
      };
    }
    case 'curve': {
      const x2 = el.x2 ?? el.x + 140;
      const y2 = el.y2 ?? el.y;
      const cx = el.cx ?? (el.x + x2) / 2;
      const cy = el.cy ?? Math.min(el.y, y2) - 55;
      const d = gen.curve(
        [
          [el.x, el.y],
          [cx, cy],
          [x2, y2],
        ],
        common,
      );
      return {
        ...extract(d),
        tipStart: { x: el.x, y: el.y },
        tipEnd: { x: x2, y: y2 },
      };
    }
    case 'highlight': {
      const w = el.w ?? 320;
      const h = el.h ?? 42;
      const d = gen.rectangle(el.x - w / 2, el.y - h / 2, w, h, {
        seed,
        roughness: 1.8,
        stroke: 'none',
        fill: palette.fill,
        fillStyle: 'solid',
      });
      return {
        ...extract(d),
        tipStart: { x: el.x - w / 2, y: el.y },
        tipEnd: { x: el.x + w / 2, y: el.y },
      };
    }
    case 'check': {
      const d = gen.linearPath(
        [
          [el.x - 10, el.y - 1],
          [el.x - 3, el.y + 7],
          [el.x + 11, el.y - 9],
        ],
        { ...common, strokeWidth: 3.1, roughness: 0.9 },
      );
      return {
        ...extract(d),
        tipStart: { x: el.x - 10, y: el.y },
        tipEnd: { x: el.x + 11, y: el.y - 9 },
      };
    }
    case 'icon': {
      const paths = SKETCH_ICONS[el.icon || 'bulb'] || SKETCH_ICONS.bulb;
      return {
        strokePaths: paths,
        fillPaths: [],
        tipStart: { x: el.x - 18, y: el.y - 12 },
        tipEnd: { x: el.x + 18, y: el.y + 12 },
      };
    }
    default:
      return {
        strokePaths: [],
        fillPaths: [],
        tipStart: { x: el.x - 40, y: el.y },
        tipEnd: { x: el.x + 40, y: el.y },
      };
  }
}

interface AnimatedStrokeProps {
  d: string;
  stroke: string;
  strokeWidth: number;
  dashed?: boolean;
  progress: number; // 0..1
}

function AnimatedStroke({ d, stroke, strokeWidth, dashed, progress }: AnimatedStrokeProps) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [length, setLength] = useState(0);

  useEffect(() => {
    if (pathRef.current) {
      try {
        setLength(pathRef.current.getTotalLength());
      } catch {
        setLength(300);
      }
    }
  }, [d]);

  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped <= 0) return null;

  if (dashed) {
    return (
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="8 7"
        style={{ opacity: clamped }}
      />
    );
  }

  return (
    <path
      ref={pathRef}
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={length > 0 ? length : undefined}
      strokeDashoffset={length > 0 ? length * (1 - clamped) : undefined}
    />
  );
}

interface WhiteboardCanvasProps {
  scene: LessonScene;
  progress: number; // 0..1 across entire scene
  isDrawingActive: boolean;
}

export default function WhiteboardCanvas({
  scene,
  progress,
  isDrawingActive,
}: WhiteboardCanvasProps) {
  const items = useMemo(() => {
    const sorted = [...(scene.elements || [])].sort((a, b) => a.stepOrder - b.stepOrder);
    return sorted.map((el, idx) => ({
      el,
      key: `${scene.id}-${idx}-${el.kind}`,
      shape: buildRoughPaths(el, deterministicSeed(`${scene.id}-${idx}-${el.kind}-${el.x}-${el.y}`)),
      palette: INK_PALETTE[el.color || 'pencil'],
    }));
  }, [scene]);

  const totalSteps = Math.max(1, items.length);
  // Finish all drawing slightly before 88% of scene so learner can admire the full diagram
  const drawTimeline = Math.min(1, Math.max(0, progress / 0.88));
  const scaled = drawTimeline * totalSteps;

  // Find active pencil tip coordinates
  let pencilTip: { x: number; y: number } | null = null;
  if (isDrawingActive && drawTimeline > 0.005 && drawTimeline < 0.998) {
    const activeIdx = Math.min(totalSteps - 1, Math.floor(scaled));
    const localP = Math.min(1, Math.max(0, scaled - activeIdx));
    const activeItem = items[activeIdx];
    if (activeItem) {
      pencilTip = {
        x: activeItem.shape.tipStart.x + (activeItem.shape.tipEnd.x - activeItem.shape.tipStart.x) * localP,
        y: activeItem.shape.tipStart.y + (activeItem.shape.tipEnd.y - activeItem.shape.tipStart.y) * localP,
      };
    }
  }

  return (
    <div className="relative w-full overflow-hidden rounded-[18px] border-[1.5px] border-[#d8cdba] sketch-canvas-grid shadow-[0_12px_28px_-18px_rgba(52,40,26,0.2)]">
      {/* Subtle top-edge paper margin line */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-[#ebe2d2]" />

      <svg
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        className="block h-auto w-full select-none"
        role="img"
        aria-label={`Animated whiteboard diagram: ${scene.title}`}
      >
        {/* Subtle horizontal notebook guide tint at bottom */}
        <line
          x1="44"
          y1={CANVAS_H - 28}
          x2={CANVAS_W - 44}
          y2={CANVAS_H - 28}
          stroke="#e5dccb"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {items.map(({ el, key, shape, palette }, idx) => {
          const localProgress = Math.min(1, Math.max(0, scaled - idx));
          if (localProgress <= 0) return null;

          const fillOpacity = el.kind === 'highlight' ? Math.min(0.75, localProgress * 0.9) : Math.max(0, (localProgress - 0.35) / 0.65) * 0.88;
          const labelOpacity = el.kind === 'heading' || el.kind === 'text' || el.kind === 'formula'
            ? Math.min(1, localProgress * 1.4)
            : Math.max(0, (localProgress - 0.3) / 0.55);

          const isTextOnly = el.kind === 'heading' || el.kind === 'text' || el.kind === 'formula';
          const iconScale = el.size === 'lg' ? 1.2 : el.size === 'sm' ? 0.78 : 1;

          // Compute clean wrapped lines for labels inside boxes vs free text
          const maxChars = el.kind === 'rect' ? Math.max(12, Math.floor((el.w ?? 160) / 8.5)) : el.kind === 'circle' ? 10 : el.kind === 'check' ? 56 : 44;
          const lines = el.label ? wrapLines(el.label, maxChars) : [];
          const fontSize =
            el.kind === 'heading'
              ? 34
              : el.kind === 'formula'
                ? el.size === 'lg'
                  ? 25
                  : 20
                : el.kind === 'circle'
                  ? (el.label?.length || 0) <= 4
                    ? 24
                    : 15
                  : el.size === 'lg'
                    ? 22
                    : el.size === 'sm'
                      ? 15
                      : 18;
          const lineHeight = fontSize * 1.22;

          return (
            <g key={key}>
              {/* Soft watercolor fill layer */}
              {shape.fillPaths.map((d, fIdx) => (
                <path
                  key={`${key}-fill-${fIdx}`}
                  d={d}
                  fill={palette.fill}
                  stroke="none"
                  style={{ opacity: fillOpacity }}
                />
              ))}

              {/* Progressive hand-drawn stroke layer */}
              {el.kind === 'icon' ? (
                <g transform={`translate(${el.x}, ${el.y}) scale(${iconScale})`}>
                  {shape.strokePaths.map((d, sIdx) => (
                    <AnimatedStroke
                      key={`${key}-ico-${sIdx}`}
                      d={d}
                      stroke={palette.stroke}
                      strokeWidth={2.3}
                      progress={localProgress}
                    />
                  ))}
                </g>
              ) : (
                shape.strokePaths.map((d, sIdx) => {
                  const subCount = shape.strokePaths.length;
                  const subP = Math.min(1, Math.max(0, localProgress * subCount - sIdx * 0.65));
                  return (
                    <AnimatedStroke
                      key={`${key}-str-${sIdx}`}
                      d={d}
                      stroke={palette.stroke}
                      strokeWidth={el.kind === 'underline' ? 3.2 : el.kind === 'check' ? 3.1 : 2.1}
                      dashed={el.dashed}
                      progress={subP}
                    />
                  );
                })
              )}

              {/* Text label rendering */}
              {lines.length > 0 && (
                <text
                  x={el.kind === 'check' ? el.x + 24 : el.x}
                  y={
                    el.kind === 'check'
                      ? el.y + 6
                      : el.y - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.34
                  }
                  textAnchor={el.kind === 'check' ? 'start' : 'middle'}
                  fill={palette.text}
                  className={
                    el.kind === 'formula'
                      ? 'font-mono-math'
                      : el.kind === 'heading'
                        ? 'font-hand'
                        : el.kind === 'text' && el.size === 'sm'
                          ? ''
                          : 'font-hand'
                  }
                  style={{
                    fontSize: `${fontSize}px`,
                    fontWeight: el.kind === 'heading' ? 700 : el.kind === 'formula' ? 500 : 600,
                    opacity: labelOpacity,
                    transform: isTextOnly ? `translateY(${(1 - Math.min(1, localProgress * 1.4)) * 6}px)` : undefined,
                  }}
                >
                  {lines.map((line, lIdx) => (
                    <tspan
                      key={`${key}-l-${lIdx}`}
                      x={el.kind === 'check' ? el.x + 24 : el.x}
                      dy={lIdx === 0 ? 0 : lineHeight}
                    >
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}

        {/* Charming moving pencil tip while drawing */}
        {pencilTip && (
          <g
            transform={`translate(${pencilTip.x}, ${pencilTip.y}) rotate(-32)`}
            style={{ pointerEvents: 'none', transition: 'transform 60ms linear' }}
          >
            {/* Tip shadow */}
            <ellipse cx="4" cy="4" rx="5" ry="2.2" fill="rgba(46,42,37,0.16)" />
            {/* Wooden cone */}
            <polygon points="0,0 7,-14 14,-14 0,0" fill="#ebd1b2" stroke="#3c3630" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="0,0 3,-6 6,-6" fill="#3c3630" />
            {/* Soft violet pencil barrel */}
            <rect x="7" y="-44" width="9" height="30" rx="1.5" fill="#9a89be" stroke="#3c3630" strokeWidth="1.2" transform="rotate(0)" />
            {/* Ferrule + eraser */}
            <rect x="7" y="-50" width="9" height="6" fill="#e5d7be" stroke="#3c3630" strokeWidth="1.2" />
            <rect x="7" y="-56" width="9" height="6" rx="2" fill="#e8b8b8" stroke="#3c3630" strokeWidth="1.2" />
          </g>
        )}
      </svg>

      {/* Subtle corner page label */}
      <div className="pointer-events-none absolute right-4 bottom-2.5 text-[12px] text-[#8a8073] tabular-nums">
        {scene.subtitle ? `${scene.subtitle}` : scene.title}
      </div>
    </div>
  );
}
