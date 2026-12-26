"use client";

import { useEffect, useRef } from "react";
import type { Media } from "@/types/common";

/**
 * One smooth centre line for the whole art: it rises from the bottom left, crests just past the paper, then rolls over the
 * three stop dots (Figma vectors 9 and 10 joined). Every join keeps the same direction, so there is no kink.
 * Art is drawn 1440 wide; y is measured from the top of the art box.
 */
const WAVE =
  "M167 258 C178 186 232 118 300 106 C340 99 372 106 410 124 C470 152 530 200 592 220 C620 229 640 234 662 234 C760 234 850 130 906 66 C940 26 975 24 1004 26 C1060 30 1110 120 1160 175 C1190 208 1210 212 1220 206 C1260 190 1310 150 1335 118";
/** The three stop dots (Figma: 16px circles). The journey icon changes as the line reaches each one. */
const DOTS = [
  { x: 592, y: 220 },
  { x: 906, y: 66 },
  { x: 1220, y: 206 },
];
/** The icon sits just left of the line's tip so the line seems to be drawn by it. */
const HEAD_SHIFT = { x: -34, y: 26 };
/** How far along the wave (0 to 1, by length) each dot sits, measured from the path above. */
const REACH = [0.366, 0.624, 0.8999];
const END = REACH[2];
/** Share of the timeline spent drawing; the rest is a short hold on the finished picture. */
const DRAW = 0.93;
const DURATION = 5000;
const SAMPLES = 160;
/** Set once the art has played to the end. It lives until the page is refreshed, so moving between pages does not replay it. */
let played = false;

interface ProcessJourneyProps {
  /** Icon for step 1 (folded paper) and its small chat badge */
  paper: Media;
  paperBadge: Media;
  /** Icons for steps 2, 3 and 4 */
  icons: Media[];
}

/**
 * The process art. A solid white line fills the dotted wave from left to right while an icon rides its tip; every time
 * the line reaches a stop dot the icon becomes the next step's icon (paper, then 2, 3 and 4), the dot lights up and the
 * highlight moves to the next step card (card 1 from the start).
 * It plays once, when all the step cards are on screen, and then stays on the finished picture until the page is
 * refreshed. Up to 768px the cards are a row that slides itself to the highlighted one (Web Animations API, so no markup is changed and server rendering stays safe). Without JS or with reduced
 * motion you simply see the finished picture.
 */
export default function ProcessJourney({
  paper,
  paperBadge,
  icons,
}: ProcessJourneyProps) {
  const svg = useRef<SVGSVGElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const wave = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  const iconRefs = useRef<Array<SVGGElement | null>>([]);
  const dotRefs = useRef<Array<SVGGElement | null>>([]);

  useEffect(() => {
    const box = frame.current;
    const art = svg.current;
    /** Small screens show the art larger than the screen; slide it so the traveller (x in art units) stays in view. */
    const pan = (x: number) => {
      if (!box || !art) return;
      const w = art.getBoundingClientRect().width;
      const c = box.clientWidth;
      const max = Math.max(0, w - c);
      art.style.transform =
        max > 0
          ? `translateX(${-Math.min(max, Math.max(0, (x / 1440) * w - c * 0.55)).toFixed(1)}px)`
          : "";
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pan(DOTS[2].x);
      return;
    }
    const path = wave.current;
    const root = svg.current;
    if (!path || !root || !line.current || !head.current) return;

    // Where is the tip at each moment? Sample the wave from its start to the last dot.
    const total = path.getTotalLength();
    const stops = Math.round(SAMPLES * END);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= stops; i++) {
      const p = path.getPointAtLength((total * END * i) / stops);
      pts.push([p.x, p.y]);
    }
    // timeline position (0..1) at which the tip reaches each dot
    const at = REACH.map((r) => (r / END) * DRAW);

    const anims: Animation[] = [];
    const make = (
      el: Element | null | undefined,
      frames: Keyframe[],
      timing: KeyframeAnimationOptions = {},
    ) => {
      if (!el) return;
      const a = el.animate(frames, {
        duration: DURATION,
        easing: "linear",
        fill: "both",
        ...timing,
      });
      a.pause();
      anims.push(a);
    };

    // 1. the solid line fills the dotted one, up to the last dot
    make(line.current, [
      { offset: 0, strokeDashoffset: 1 },
      { offset: DRAW, strokeDashoffset: 1 - END },
      { offset: 1, strokeDashoffset: 1 - END },
    ]);
    // 2. the icon rides the tip, then rests on the last dot
    make(head.current, [
      ...pts.map(([x, y], i) => ({
        transform: `translate(${(x + HEAD_SHIFT.x).toFixed(1)}px, ${(y + HEAD_SHIFT.y).toFixed(1)}px)`,
        offset: (i / stops) * DRAW,
      })),
      {
        transform: `translate(${(pts[stops][0] + HEAD_SHIFT.x).toFixed(1)}px, ${(pts[stops][1] + HEAD_SHIFT.y).toFixed(1)}px)`,
        offset: 1,
      },
    ]);
    // 3. which icon is showing: paper to the first dot, then 2, 3 and 4, each popping in as the line reaches a dot
    const bounds = [0, ...at, 1];
    iconRefs.current.forEach((el, k) => {
      const from = bounds[k];
      const to = bounds[k + 1];
      const fade = 0.02;
      const first = k === 0;
      const lastIcon = k === iconRefs.current.length - 1;
      const frames: Keyframe[] = [];
      const add = (offset: number, opacity: number, scale: number) =>
        frames.push({
          offset: Math.min(1, Math.max(0, offset)),
          opacity,
          transform: `scale(${scale})`,
        });
      add(0, first ? 1 : 0, first ? 1 : 0.6);
      if (!first) {
        add(from - fade, 0, 0.6);
        add(from + fade, 1, 1.18);
        add(from + fade * 3, 1, 1);
      }
      if (!lastIcon) {
        add(to - fade, 1, 1);
        add(to + fade, 0, 0.6);
      }
      add(1, lastIcon ? 1 : 0, lastIcon ? 1 : 0.6);
      frames.sort((a, b) => (a.offset as number) - (b.offset as number));
      make(el, frames);
    });
    // 4. each dot lights up and sends out a ring as the line reaches it
    dotRefs.current.forEach((el, k) => {
      if (!el) return;
      const t = at[k];
      const core = el.querySelector(".dot-core");
      const ring = el.querySelector(".dot-ring");
      make(core, [
        { offset: 0, opacity: 0.45, transform: "scale(1)" },
        { offset: Math.max(0, t - 0.01), opacity: 0.45, transform: "scale(1)" },
        { offset: Math.min(1, t + 0.02), opacity: 1, transform: "scale(1.5)" },
        { offset: Math.min(1, t + 0.06), opacity: 1, transform: "scale(1)" },
        { offset: 1, opacity: 1, transform: "scale(1)" },
      ]);
      make(ring, [
        { offset: 0, opacity: 0, transform: "scale(1)" },
        { offset: Math.max(0, t - 0.01), opacity: 0, transform: "scale(1)" },
        { offset: Math.min(1, t + 0.005), opacity: 0.9, transform: "scale(1)" },
        { offset: Math.min(1, t + 0.09), opacity: 0, transform: "scale(3.4)" },
        { offset: 1, opacity: 0, transform: "scale(3.4)" },
      ]);
    });

    // 5. the step cards: the highlight (colour and ring, no movement) moves on each time the line reaches a dot.
    const section = root.closest("section");
    const list = section?.querySelector("ol");
    const cards = Array.from(list?.querySelectorAll(".step-card") ?? []);
    const rest = {
      backgroundColor: "#ffffff",
      boxShadow: "0 0 0 0px rgb(77 139 255 / 0), 0 17px 23px 0px rgb(8 46 142 / 0.16)",
    };
    const lit = {
      backgroundColor: "#e7eeff",
      boxShadow: "0 0 0 4px rgb(77 139 255 / 1), 0 26px 44px 0px rgb(0 10 50 / 0.45)",
    };
    const FADE = 0.03;
    cards.slice(0, at.length + 1).forEach((card, k) => {
      const from = k > 0 ? at[k - 1] : 0;
      const to = k < at.length ? at[k] : null;
      make(card, [
        ...(k === 0
          ? [{ offset: 0, ...lit }]
          : [
              { offset: 0, ...rest },
              { offset: from, ...rest },
              { offset: from + FADE, ...lit },
            ]),
        ...(to === null
          ? [{ offset: 1, ...lit }]
          : [
              { offset: to, ...lit },
              { offset: to + FADE, ...rest },
              { offset: 1, ...rest },
            ]),
      ]);
    });

    // Playback: starts when every card is on screen and runs to the end on its own, even if the visitor scrolls away.
    let started = 0; // timestamp of the first frame; 0 = waiting
    let raf = 0;
    // Sliding row (up to 768px): the highlighted card slides into the first card's spot and the one before it moves off
    // to the left. The position is worked out from the same clock as the line, on every frame, so they cannot drift.
    let progress = 0;
    const SLIDE = 0.07; // share of the timeline one slide takes
    const follow = (current: number) => {
      if (!list || list.scrollWidth <= list.clientWidth + 1) return;
      const lefts = (cards as HTMLElement[]).map((c) => c.offsetLeft - (cards[0] as HTMLElement).offsetLeft);
      let left = 0;
      at.forEach((t, k) => {
        if (lefts[k + 1] === undefined) return;
        const p = Math.min(1, Math.max(0, (current - t) / SLIDE));
        left += (lefts[k + 1] - lefts[k]) * p * p * (3 - 2 * p); // eased in and out
      });
      list.scrollLeft = left;
    };
    const show = (current: number) => {
      progress = current;
      follow(current);
      const f = Math.min(1, current / DRAW) * stops;
      const i = Math.min(stops - 1, Math.floor(f));
      pan(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (f - i));
      anims.forEach((a) => {
        a.currentTime = current * DURATION;
      });
    };
    const tick = (now: number) => {
      started ||= now;
      const current = Math.min(1, (now - started) / DURATION);
      show(current);
      raf = current < 1 ? requestAnimationFrame(tick) : 0;
      if (current === 1) played = true;
    };
    const check = () => {
      const vh = window.innerHeight;
      const artBox = root.getBoundingClientRect();
      // in the sliding row only the first card has to be seen (the row also has spare padding around it)
      const slider = list && list.scrollWidth > list.clientWidth + 1;
      const cardsBox = ((slider ? cards[0] : list) ?? root).getBoundingClientRect();
      if (!artBox.height || !cardsBox.height) return; // page is hidden
      const seen = Math.min(cardsBox.bottom, vh) - Math.max(cardsBox.top, 0);
      let ready: boolean;
      if (slider && cardsBox.bottom - artBox.top <= vh) {
        // the line and the card fit together: wait until both are really on screen
        ready = artBox.top >= -artBox.height * 0.1 && seen >= cardsBox.height * 0.9;
      } else if (!slider && cardsBox.height <= vh) {
        ready = seen >= cardsBox.height * 0.95 && artBox.top >= -artBox.height * 0.35;
      } else {
        // a very short screen (phone held sideways): start when the line is near the top
        ready = artBox.top <= vh * 0.2 && artBox.bottom > 0;
      }
      if (ready) {
        window.removeEventListener("scroll", check);
        window.removeEventListener("resize", check);
        raf = requestAnimationFrame(tick);
      }
    };
    // after a rotation the row is put back on the highlighted card (phones also send "resize" while scrolling, when the
    // address bar hides; the width stays the same then and a card the visitor swiped to is left alone)
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      show(progress);
    };
    window.addEventListener("resize", onResize, { passive: true });
    if (played) {
      show(1);
    } else {
      show(0);
      window.addEventListener("scroll", check, { passive: true });
      window.addEventListener("resize", check, { passive: true });
      check();
    }

    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
      anims.forEach((a) => a.cancel());
    };
  }, []);

  const last = icons.length; // index of the final icon in iconRefs
  const endPt = DOTS[2];

  return (
    <div ref={frame} className="max-[769px]:overflow-hidden max-[769px]:pt-7">
      <svg
        ref={svg}
        viewBox="0 0 1440 290"
        className="block h-auto w-full overflow-visible max-[769px]:w-[975px] max-[769px]:max-w-none"
        fill="none"
        aria-hidden
      >
        {/* the dotted wave */}
        <path
          ref={wave}
          d={WAVE}
          stroke="rgb(231 238 255 / 0.55)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="14 12"
        />
        {/* the solid line that fills it (pathLength=1 so the dash maths is in fractions) */}
        <path
          ref={line}
          d={WAVE}
          pathLength={1}
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1"
          strokeDashoffset={1 - END}
        />
        {DOTS.map((d, k) => (
          <g
            key={d.x}
            ref={(el) => {
              dotRefs.current[k] = el;
            }}
            transform={`translate(${d.x} ${d.y})`}
          >
            <circle
              className="dot-ring"
              r="8"
              fill="none"
              stroke="#e7eeff"
              strokeWidth="2"
              style={{
                transformBox: "fill-box",
                transformOrigin: "center",
                opacity: 0,
              }}
            />
            <circle
              className="dot-core"
              r="8"
              fill="#e7eeff"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          </g>
        ))}
        {/* the traveller: all four icons stacked, only the current one shows */}
        <g
          ref={head}
          style={{
            transform: `translate(${endPt.x + HEAD_SHIFT.x}px, ${endPt.y + HEAD_SHIFT.y}px)`,
          }}
        >
          {[0, ...icons.map((_, i) => i + 1)].map((n) => (
            <g
              key={n}
              ref={(el) => {
                iconRefs.current[n] = el;
              }}
              style={{
                transformBox: "fill-box",
                transformOrigin: "center",
                opacity: n === last ? 1 : 0,
              }}
            >
              {n === 0 ? (
                <>
                  <image
                    href={paper.src}
                    x="-69.5"
                    y="-81"
                    width="139"
                    height="162"
                  />
                  <image
                    href={paperBadge.src}
                    x="22"
                    y="-76"
                    width="26"
                    height="26"
                  />
                </>
              ) : (
                <image
                  href={icons[n - 1].src}
                  x="-69.5"
                  y="-81"
                  width="139"
                  height="162"
                />
              )}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
