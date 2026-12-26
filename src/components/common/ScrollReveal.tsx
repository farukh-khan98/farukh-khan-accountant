"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Site-wide scroll motion, mounted once in the shared layout:
 *  - `data-reveal` elements animate in when they scroll into view (variants below);
 *  - `data-parallax="0.1"` elements drift against the scroll while on screen;
 *  - a thin progress bar at the top follows how far down the page you are.
 *
 * Everything runs through the Web Animations API, so no attribute or style on server-rendered markup is
 * ever changed: React's hydration check never sees a difference. Content is fully visible until this runs,
 * so search engines, no-JS visitors and people who ask for reduced motion always get the plain page.
 * Elements already on screen when the page opens are left alone (nothing flickers, and the hero photo, the
 * LCP element, is never delayed); only the decorative chart wipe plays there too. It re-scans after every
 * client-side navigation.
 */

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const SPRING = "cubic-bezier(0.34, 1.4, 0.64, 1)";

interface Recipe {
  frames: Keyframe[];
  duration: number;
  easing: string;
}

const slide = (x: number, y: number): Recipe => ({
  frames: [
    { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0)` },
    { opacity: 1, transform: "translate3d(0, 0, 0)" },
  ],
  duration: 900,
  easing: EASE,
});

function recipeFor(el: HTMLElement): Recipe {
  switch (el.dataset.reveal) {
    case "left":
      return slide(-64, 0);
    case "right":
      return slide(64, 0);
    case "fade":
      return { frames: [{ opacity: 0 }, { opacity: 1 }], duration: 900, easing: EASE };
    case "card":
      // rise from below with a slight 3D tilt, coming into focus
      return {
        frames: [
          { opacity: 0, transform: "perspective(1000px) translate3d(0, 70px, 0) rotateX(14deg) scale(0.94)", filter: "blur(6px)" },
          { opacity: 1, transform: "perspective(1000px) translate3d(0, 0, 0) rotateX(0deg) scale(1)", filter: "blur(0px)" },
        ],
        duration: 1100,
        easing: SPRING,
      };
    case "rise": {
      // slides up out of the envelope that is drawn over it
      const lift = (el.parentElement?.clientWidth ?? 600) * 0.22;
      return {
        frames: [
          { opacity: 0, transform: `translate3d(0, ${lift}px, 0)` },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        duration: 1300,
        easing: EASE,
      };
    }
    case "draw":
      // wiped open from the left, at an even pace, so chart lines look like they are being drawn
      return {
        frames: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }],
        duration: 2200,
        easing: "cubic-bezier(0.45, 0.05, 0.35, 1)",
      };
    case "image":
      // wiped open from the top
      return {
        frames: [{ clipPath: "inset(0 0 100% 0 round 20px)" }, { clipPath: "inset(0 0 0% 0 round 20px)" }],
        duration: 1200,
        easing: EASE,
      };
    default:
      return slide(0, 44);
  }
}

/** Builds paused animations whose first frame is already applied (fill: both), i.e. the "waiting" look. */
function prepare(el: HTMLElement): Animation[] {
  const delay = Number(el.dataset.revealDelay ?? 0);
  const make = (target: Element, frames: Keyframe[], duration: number, easing: string, extraDelay = 0) => {
    const a = target.animate(frames, { duration, easing, delay: delay + extraDelay, fill: "both" });
    a.pause();
    return a;
  };

  if (el.dataset.reveal === "words") {
    return Array.from(el.querySelectorAll<HTMLElement>(".w > span")).map((word, i) =>
      make(
        word,
        [
          { transform: "translate3d(0, 170%, 0) rotate(5deg)" },
          { transform: "translate3d(0, 0, 0) rotate(0deg)" },
        ],
        1000,
        EASE,
        i * 70,
      ),
    );
  }

  const r = recipeFor(el);
  const list = [make(el, r.frames, r.duration, r.easing)];
  if (el.dataset.reveal === "image") {
    const img = el.querySelector("img");
    if (img) list.push(make(img, [{ transform: "scale(1.3)" }, { transform: "scale(1)" }], 1600, EASE));
  }
  return list;
}

/** Chart wipes already played, by page. It lives until the page is refreshed, so coming back to a page does not replay them. */
const drawn = new Set<string>();

export default function ScrollReveal() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const all: Animation[] = [];

    // ---- reveal ----
    // A fully clipped element (the photo wipe) never counts as "intersecting", so it is watched through their parent.
    const watched = new Map<Element, Animation[]>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const anims = watched.get(entry.target);
          if (!anims) continue;
          io.unobserve(entry.target);
          watched.delete(entry.target);
          for (const a of anims) {
            a.play();
            // once finished, hand control back to the element's own styles (hover effects etc.)
            a.finished.then(() => a.cancel()).catch((err: unknown) => {
              if (err instanceof Error && err.name !== "AbortError") console.debug(err);
            });
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    // A chart wipe ("draw") has its lines near the bottom of a tall box, so it waits until most of the box is on screen,
    // and plays even if the page opened there. It plays once, then the chart stays until the page is refreshed.
    // It also waits for its picture: a wipe over a still-downloading image shows nothing, then the chart just pops in.
    const drawers: IntersectionObserver[] = [];
    const teardown = new AbortController();
    const drawWhenSeen = (el: HTMLElement, key: string) => {
      const box = el.parentElement ?? el;
      const [anim] = prepare(el);
      all.push(anim);
      const height = box.getBoundingClientRect().height;
      const needed = height ? Math.min(0.6, (window.innerHeight * 0.6) / height) : 0.6; // short windows can't show 60%
      const img = el.querySelector("img");
      let loaded = !img || img.complete;
      let seen = false;
      const start = () => {
        if (!loaded || !seen || anim.playState !== "paused") return;
        observer.disconnect();
        anim.play();
        anim.finished
          .then(() => {
            drawn.add(key);
            anim.cancel(); // the chart's own styles show it in full
          })
          .catch((err: unknown) => {
            if (err instanceof Error && err.name !== "AbortError") console.debug(err);
          });
      };
      if (img && !loaded) {
        const done = () => {
          loaded = true;
          start();
        };
        img.addEventListener("load", done, { once: true, signal: teardown.signal });
        img.addEventListener("error", done, { once: true, signal: teardown.signal });
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          seen = entry.isIntersecting && entry.intersectionRatio >= needed - 0.01;
          start();
        },
        { threshold: [0, needed] },
      );
      observer.observe(box);
      drawers.push(observer);
    };

    for (const [i, el] of Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).entries()) {
      if (el.dataset.reveal === "draw") {
        const key = `${pathname}#${i}`;
        if (!drawn.has(key)) drawWhenSeen(el, key);
        continue;
      }
      const { top, bottom } = el.getBoundingClientRect();
      if (top <= window.innerHeight * 0.92 || bottom <= 0) continue; // already on screen (or above): leave it alone
      // cards waiting off to the side in a sliding row stay visible, so they never pop in mid-slide
      if (el.parentElement?.hasAttribute("data-slider") && window.matchMedia("(max-width: 768px)").matches) continue;
      const anims = prepare(el);
      all.push(...anims);
      const target = el.dataset.reveal === "image" && el.parentElement ? el.parentElement : el;
      watched.set(target, [...(watched.get(target) ?? []), ...anims]);
      io.observe(target);
    }

    // ---- parallax: a paused animation scrubbed by scroll position ----
    const drifters = new Map<HTMLElement, Animation>();
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"))) {
      const reach = (Number(el.dataset.parallax) || 0) * 300;
      const a = el.animate(
        [{ transform: `translate3d(0, ${reach}px, 0)` }, { transform: `translate3d(0, ${-reach}px, 0)` }],
        { duration: 1000, fill: "both" },
      );
      a.pause();
      a.currentTime = 500;
      drifters.set(el, a);
      all.push(a);
    }
    const onScreen = new Set<HTMLElement>();
    const vis = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) onScreen.add(e.target as HTMLElement);
          else onScreen.delete(e.target as HTMLElement);
        }
        frame();
      },
      { rootMargin: "20% 0px" },
    );
    drifters.forEach((_, el) => vis.observe(el));

    let raf = 0;
    const update = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      onScreen.forEach((el) => {
        const r = el.getBoundingClientRect();
        // -1 .. 1, clamped so far-away elements never drift out of their section
        const offset = Math.max(-1, Math.min(1, (r.top + r.height / 2 - mid) / window.innerHeight));
        const a = drifters.get(el);
        if (a) a.currentTime = ((offset + 1) / 2) * 1000;
      });
      if (bar.current) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      }
    };
    function frame() {
      if (!raf) raf = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", frame, { passive: true });
    window.addEventListener("resize", frame, { passive: true });
    frame();

    return () => {
      io.disconnect();
      drawers.forEach((observer) => observer.disconnect());
      teardown.abort();
      vis.disconnect();
      window.removeEventListener("scroll", frame);
      window.removeEventListener("resize", frame);
      if (raf) cancelAnimationFrame(raf);
      all.forEach((a) => a.cancel()); // leave nothing hidden if we are torn down mid-way
    };
  }, [pathname]);

  return <div ref={bar} aria-hidden className="scroll-progress" />;
}
