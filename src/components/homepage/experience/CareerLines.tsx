import type { CSSProperties } from "react";

/** The blue career line, left to right, traced from public/images/home/career-chart.svg (1295 x 884). */
const LINE = "M48.5 851.5L111.5 782.5H182.5L253.5 711.5L395.5 569.5H536.5L679.5 427.5H750.5L822 499L963.5 214.5H1101.5";
/** The four square stops on it, in order. */
const STOPS: Array<[number, number]> = [
  [253.5, 710.5],
  [536.5, 568.5],
  [820.5, 497.5],
  [1101.5, 214.5],
];

/**
 * Moving light over the career chart: a bright streak runs along the line, a spark climbs each upright and every stop
 * sends out a ring (see `.career-*` in globals.css). It is drawn on the chart artwork's own coordinates, so artwork
 * with a different layout needs these numbers updated. Not shown with reduced motion.
 */
export default function CareerLines() {
  return (
    <svg aria-hidden viewBox="0 0 1295 884" fill="none" className="career-motion pointer-events-none absolute top-0 left-0 w-full">
      {/* soft glow under a sharp core, both moving together */}
      <path d={LINE} pathLength={100} className="career-streak" stroke="#0088ff" strokeOpacity="0.35" strokeWidth="9" strokeLinecap="round" />
      <path d={LINE} pathLength={100} className="career-streak" stroke="#4db2ff" strokeWidth="3" strokeLinecap="round" />
      {STOPS.map(([x, y], i) => (
        <g key={x} style={{ "--d": `${i * 0.9}s` } as CSSProperties}>
          <path d={`M${x} 851V${y}`} pathLength={100} className="career-climb" stroke="#4db2ff" strokeWidth="3" strokeLinecap="round" />
          <rect x={x - 8} y={y - 8} width="16" height="16" rx="4" className="career-ring" stroke="#1256ff" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
