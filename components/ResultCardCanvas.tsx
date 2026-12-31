'use client';

import { useId } from 'react';
import { GLYPHS, KERNS } from '@/lib/cardFont';
import { CARD_POSITIONS, cardHeading, cardTitle, type ResultCardContent } from '@/lib/resultCards';
import { flagUrl } from '@/utils/countryFlag';

/**
 * The official result card: the template image with names, teams, cities, flags and judge drawn on top.
 * It is one SVG in the template's own pixel coordinates, so every overlay keeps its exact place at any
 * size (phone, desktop, print, PNG export).
 */
export const CARD_SIZE = 1588;

// Text is drawn as letter outlines, not with a web font: browsers distort small bold text, and outlines look
// the same on every device and in the PNG. This font is used only for scripts the outlines lack (e.g. Urdu).
const FALLBACK_FONT = { family: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', weight: 700 };
const OUTLINE = 18; // 1/1000 em; the lettering in the Canva design is slightly heavier than Syne Bold

// Measured in the Canva design (page 2): the flag squares, the text line of each row (level with the medal
// names, which are not exactly in the middle of the bars) and the columns under NAME / TEAM / CITY.
// Text sizes are 1.1 times those in Canva: its font (Body Grotesque Large, not licensed for websites) is that
// much bigger than Syne Bold.
const FLAG_CENTERS = [628.5, 770, 911.5, 1053];
const TEXT_CENTERS = [630.5, 776, 911.5, 1058.5];
const FLAG = { centerX: 174.5, radius: 40 };
const COLUMNS = {
  name: { x: 271, width: 362, size: 31 },
  team: { x: 652, width: 275, size: 31 },
  city: { x: 967, width: 288, size: 31 },
};
const HEADING = { x: CARD_SIZE / 2, width: 1180, centerY: 453.5, size: 46.5, fill: '#014510' };
const DECLARED = { centerY: 1159, size: 40, width: 860 };
const DECLARED_X = { empty: 382, filled: 790.5 };

const canDraw = (text: string) => [...text].every((char) => char in GLYPHS);

const baseLetter = (char: string) => char.normalize('NFD')[0];

/** Letters of a line with their x positions, in 1/1000 em. */
const layOut = (text: string) => {
  let x = 0;
  let previous = '';
  const letters = [...text].map((char) => {
    x += KERNS[previous + baseLetter(char)] || 0;
    const letter = { x, path: GLYPHS[char][1] };
    x += GLYPHS[char][0];
    previous = baseLetter(char);
    return letter;
  });
  return { letters, width: x };
};

let measureContext: CanvasRenderingContext2D | null = null;

/** Width of the text at font size 1. */
const unitWidth = (text: string): number => {
  if (canDraw(text)) return layOut(text).width / 1000;
  if (typeof document !== 'undefined') measureContext ??= document.createElement('canvas').getContext('2d');
  if (!measureContext) return text.length * 0.65;
  measureContext.font = `${FALLBACK_FONT.weight} 100px ${FALLBACK_FONT.family}`;
  return measureContext.measureText(text).width / 100;
};

/** Splits the words into at most `count` lines so that the widest line is as narrow as possible. */
const splitLines = (words: string[], count: number): { lines: string[]; width: number } => {
  const whole = words.join(' ');
  let best = { lines: [whole], width: unitWidth(whole) };
  if (count === 1) return best;
  for (let i = 1; i < words.length; i++) {
    const first = words.slice(0, i).join(' ');
    const rest = splitLines(words.slice(i), count - 1);
    const width = Math.max(unitWidth(first), rest.width);
    if (width < best.width) best = { lines: [first, ...rest.lines], width };
  }
  return best;
};

// Largest share of the column's font size allowed for one, two and three lines (three must fit a bar).
const LINE_SCALE = [1, 1, 0.85];
const LINE_HEIGHT = [1.25, 1.25, 1.12];

// The soft shadow of the design, built from faint wide strokes: SVG filters are blurry or missing in some
// browsers' print and PNG output.
const SHADOW = { offset: 60, opacity: 0.045, widths: [40, 90, 140, 190] };


/** Largest size at which the text fits the width; another line is added only when that is clearly bigger. */
const fitText = (text: string, width: number, maxSize: number, maxLines: number) => {
  let best = { lines: [text], size: 0 };
  for (let count = 1; count <= maxLines; count++) {
    const split = splitLines(text.split(' '), count);
    const size = Math.min(maxSize * LINE_SCALE[count - 1], width / Math.max(split.width, 0.01));
    if (size > best.size * 1.12) best = { lines: split.lines, size };
  }
  return best;
};

function FittedText({
  text,
  x,
  centerY,
  width,
  size: maxSize,
  fill = '#ffffff',
  anchor = 'start',
  maxLines = 3,
  shadow = false,
}: {
  text: string;
  x: number;
  centerY: number;
  width: number;
  size: number;
  fill?: string;
  anchor?: 'start' | 'middle';
  maxLines?: number;
  shadow?: boolean;
}) {
  const clean = text.normalize('NFC').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!clean) return null;
  const { lines, size } = fitText(clean, width, maxSize, maxLines);
  const lineHeight = size * LINE_HEIGHT[lines.length - 1];
  // 0.325em is half the font's capital height, which centres capitals on centerY.
  const firstBaseline = centerY + size * 0.325 - ((lines.length - 1) * lineHeight) / 2;
  return (
    <>
      {lines.map((line, i) => {
        const y = firstBaseline + i * lineHeight;
        if (!canDraw(line)) {
          return (
            <text
              key={i}
              x={x}
              y={y}
              fill={fill}
              fontSize={size}
              fontWeight={FALLBACK_FONT.weight}
              fontFamily={FALLBACK_FONT.family}
              textAnchor={anchor}
            >
              {line}
            </text>
          );
        }
        const { letters, width: lineWidth } = layOut(line);
        const scale = size / 1000;
        const left = anchor === 'middle' ? x - (lineWidth * scale) / 2 : x;
        const outlines = letters.map((letter, n) =>
          letter.path ? <path key={n} transform={`translate(${letter.x} 0)`} d={letter.path} /> : null
        );
        return (
          <g key={i} transform={`translate(${left} ${y}) scale(${scale} ${-scale})`} strokeLinejoin="round">
            {shadow &&
              SHADOW.widths.map((width) => (
                <g
                  key={width}
                  transform={`translate(${SHADOW.offset / 2} ${-SHADOW.offset})`}
                  fill="#000000"
                  stroke="#000000"
                  strokeWidth={width}
                  opacity={SHADOW.opacity}
                >
                  {outlines}
                </g>
              ))}
            <g fill={fill} stroke={fill} strokeWidth={OUTLINE}>
              {outlines}
            </g>
          </g>
        );
      })}
    </>
  );
}

export default function ResultCardCanvas({
  card,
  highRes = false,
}: {
  card: ResultCardContent;
  /** Use the 3176px template (PNG export and print) instead of the 1588px one. */
  highRes?: boolean;
}) {
  const clipId = useId();
  const title = cardTitle(card);
  const declared = card.declaredBy.trim() !== '';
  const rows = CARD_POSITIONS.map((position) => card.rows.find((r) => r.position === position && r.name.trim()));

  const label = [
    `Official result card: ${title}`,
    ...rows.flatMap((r) => (r ? [`${r.position}: ${[r.name, r.team, r.city].filter(Boolean).join(', ')}`] : [])),
    card.declaredBy ? `Declared by ${card.declaredBy}` : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <svg
      viewBox={`0 0 ${CARD_SIZE} ${CARD_SIZE}`}
      role="img"
      aria-label={label}
      className="block h-auto w-full select-none"
    >
      <image
        href={`/images/result-card-v2${highRes ? '-2x' : ''}.jpg`}
        width={CARD_SIZE}
        height={CARD_SIZE}
      />

      <FittedText text={cardHeading(card)} anchor="middle" maxLines={1} shadow {...HEADING} />

      {rows.map((row, i) =>
        row ? (
          <g key={row.position}>
            <clipPath id={`${clipId}-${i}`}>
              <circle cx={FLAG.centerX} cy={FLAG_CENTERS[i]} r={FLAG.radius} />
            </clipPath>
            <circle cx={FLAG.centerX} cy={FLAG_CENTERS[i]} r={FLAG.radius} fill="#ffffff" />
            <image
              href={flagUrl(row.countryCode)}
              x={FLAG.centerX - FLAG.radius}
              y={FLAG_CENTERS[i] - FLAG.radius}
              width={FLAG.radius * 2}
              height={FLAG.radius * 2}
              // Nepal's flag is not a rectangle: show it whole on the white disc.
              preserveAspectRatio={`xMidYMid ${row.countryCode === 'np' ? 'meet' : 'slice'}`}
              clipPath={`url(#${clipId}-${i})`}
            />
            <FittedText text={row.name} centerY={TEXT_CENTERS[i]} {...COLUMNS.name} />
            <FittedText text={row.team} centerY={TEXT_CENTERS[i]} {...COLUMNS.team} />
            <FittedText text={row.city} centerY={TEXT_CENTERS[i]} {...COLUMNS.city} />
          </g>
        ) : null
      )}

      <FittedText
        text={`Declared by: ${card.declaredBy}`}
        x={declared ? DECLARED_X.filled : DECLARED_X.empty}
        anchor={declared ? 'middle' : 'start'}
        maxLines={1}
        shadow
        {...DECLARED}
      />
    </svg>
  );
}
