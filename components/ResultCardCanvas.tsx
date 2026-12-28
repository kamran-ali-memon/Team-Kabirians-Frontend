'use client';

import { useEffect, useState } from 'react';
import { CARD_POSITIONS, cardTitle, type ResultCardContent } from '@/lib/resultCards';
import { flagUrl } from '@/utils/countryFlag';

/**
 * The official result card: the template image with names, teams, cities, flags and judge drawn on top.
 * It is one SVG in the template's own pixel coordinates, so every overlay keeps its exact place at any
 * size (phone, desktop, print, PNG export).
 */
export const CARD_WIDTH = 589;
export const CARD_HEIGHT = 595;
const TEMPLATE_HEIGHT = 598;
// The template file has a grey sliver above the artwork; the card starts just below it.
const TOP_TRIM = TEMPLATE_HEIGHT - CARD_HEIGHT;

const FONT_NAME = 'Archivo Card';
const FONT_STACK = `"${FONT_NAME}", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
const FONT_WEIGHT = 800;
const WORD_SPACING = 0.1; // em, added to the font's narrow space

// Measured on the template: vertical centre of each bar, and the columns under NAME / TEAM / CITY.
const ROW_CENTERS = [239, 292, 345, 398];
const FLAG_BOX = { x: 44, width: 36, height: 30 };
const COLUMNS = {
  name: { x: 98, width: 138, size: 14, fill: '#ffffff' },
  team: { x: 243, width: 109, size: 11, fill: '#f3efe2' },
  city: { x: 359, width: 109, size: 11, fill: '#f3efe2' },
};
const DECLARED = { x: 280, width: 178, centerY: 437.5, size: 13 };
const BADGE = { centerX: CARD_WIDTH / 2, centerY: 187.5, height: 14.5, width: 470, size: 8.5 };

let measureContext: CanvasRenderingContext2D | null = null;

/** Width of the text at font size 1. */
const unitWidth = (text: string): number => {
  if (typeof document !== 'undefined') measureContext ??= document.createElement('canvas').getContext('2d');
  if (!measureContext) return text.length * 0.65;
  measureContext.font = `${FONT_WEIGHT} 100px ${FONT_STACK}`;
  const spaces = text.split(' ').length - 1;
  return measureContext.measureText(text).width / 100 + spaces * WORD_SPACING;
};

/** Largest size at which the text fits the width: on one line, or two when that is clearly bigger. */
const fitText = (text: string, width: number, maxSize: number, allowTwoLines: boolean) => {
  const single = Math.min(maxSize, width / Math.max(unitWidth(text), 0.01));
  const words = text.split(' ');
  if (!allowTwoLines || single >= maxSize * 0.8 || words.length < 2) return { lines: [text], size: single };

  let best = { lines: [text], width: Infinity };
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const widest = Math.max(...lines.map(unitWidth));
    if (widest < best.width) best = { lines, width: widest };
  }
  const double = Math.min(maxSize * 0.9, width / best.width);
  return double > single ? { lines: best.lines, size: double } : { lines: [text], size: single };
};

function FittedText({
  text,
  x,
  centerY,
  width,
  size: maxSize,
  fill,
  anchor = 'start',
  twoLines = true,
}: {
  text: string;
  x: number;
  centerY: number;
  width: number;
  size: number;
  fill: string;
  anchor?: 'start' | 'middle';
  twoLines?: boolean;
}) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const { lines, size } = fitText(clean, width, maxSize, twoLines);
  const lineHeight = size * 1.15;
  // 0.345em is half the font's capital height, which centres capitals on centerY.
  const firstBaseline = centerY + size * 0.345 - ((lines.length - 1) * lineHeight) / 2;
  return (
    <>
      {lines.map((line, i) => (
        <text
          key={i}
          x={x}
          y={firstBaseline + i * lineHeight}
          fill={fill}
          fontSize={size}
          fontWeight={FONT_WEIGHT}
          fontFamily={FONT_STACK}
          textAnchor={anchor}
          wordSpacing={size * WORD_SPACING}
        >
          {line}
        </text>
      ))}
    </>
  );
}

export default function ResultCardCanvas({ card, className = '' }: { card: ResultCardContent; className?: string }) {
  const title = cardTitle(card);
  const rows = CARD_POSITIONS.map((position) => card.rows.find((r) => r.position === position && r.name.trim()));
  const glyphs = [title, card.declaredBy, ...rows.flatMap((r) => (r ? [r.name, r.team, r.city] : []))]
    .join('')
    .toUpperCase();

  // Text is measured to fit its column, so measure again once the card font has arrived.
  const [, setFontVersion] = useState(0);
  useEffect(() => {
    let active = true;
    document.fonts
      .load(`${FONT_WEIGHT} 20px "${FONT_NAME}"`, glyphs)
      .then(() => active && setFontVersion((v) => v + 1))
      .catch(() => {}); // the fallback font stays in use
    return () => {
      active = false;
    };
  }, [glyphs]);

  const label = [
    `Official result card: ${title}`,
    ...rows.flatMap((r) => (r ? [`${r.position}: ${[r.name, r.team, r.city].filter(Boolean).join(', ')}`] : [])),
    card.declaredBy ? `Declared by ${card.declaredBy}` : '',
  ]
    .filter(Boolean)
    .join('. ');

  const badgeSize = Math.min(BADGE.size, (BADGE.width - 20) / Math.max(unitWidth(title), 0.01));
  const badgeWidth = unitWidth(title) * badgeSize + 20;

  return (
    <svg
      viewBox={`0 ${TOP_TRIM} ${CARD_WIDTH} ${CARD_HEIGHT}`}
      role="img"
      aria-label={label}
      className={`block h-auto w-full select-none ${className}`}
    >
      <image href="/images/result-card-template.jpg" width={CARD_WIDTH} height={TEMPLATE_HEIGHT} />

      {title && (
        <>
          <rect
            x={BADGE.centerX - badgeWidth / 2}
            y={BADGE.centerY - BADGE.height / 2}
            width={badgeWidth}
            height={BADGE.height}
            rx={BADGE.height / 2}
            fill="#14401f"
          />
          <FittedText
            text={title}
            x={BADGE.centerX}
            centerY={BADGE.centerY}
            width={badgeWidth - 20}
            size={badgeSize}
            fill="#f3efc0"
            anchor="middle"
            twoLines={false}
          />
        </>
      )}

      {rows.map((row, i) =>
        row ? (
          <g key={row.position}>
            <image
              href={flagUrl(row.countryCode)}
              x={FLAG_BOX.x}
              y={ROW_CENTERS[i] - FLAG_BOX.height / 2}
              width={FLAG_BOX.width}
              height={FLAG_BOX.height}
              preserveAspectRatio="xMidYMid meet"
            />
            <FittedText text={row.name.toUpperCase()} centerY={ROW_CENTERS[i]} {...COLUMNS.name} />
            <FittedText text={row.team} centerY={ROW_CENTERS[i]} {...COLUMNS.team} />
            <FittedText text={row.city} centerY={ROW_CENTERS[i]} {...COLUMNS.city} />
          </g>
        ) : null
      )}

      <FittedText text={card.declaredBy.toUpperCase()} fill="#ffffff" twoLines={false} {...DECLARED} />
    </svg>
  );
}
