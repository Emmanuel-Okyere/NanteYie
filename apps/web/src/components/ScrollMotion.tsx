"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Where each animation starts and ends, in px travelled up from the bottom of the screen. The same ranges as in styles.css. */
const PARTS: [selector: string, range: (height: number, screen: number) => [number, number]][] = [
  [".procession", (h, v) => [0, v + h]],
  [".traveller", (h, v) => [0, v + h]],
  [".rise", (h, v) => [0, Math.min(h, v) * 0.75]],
  [".stamp", (h, v) => [h * 0.2, (v + h) * 0.3]],
  [".roadline", (h, v) => [(v + h) * 0.22, (v + h) * 0.62]],
];

/** Where it sits before any animation moves it */
function box(el: Element) {
  if (el instanceof HTMLElement) return { top: (el.offsetParent?.getBoundingClientRect().top ?? 0) + el.offsetTop, height: el.offsetHeight };
  return { top: el.parentElement!.getBoundingClientRect().top, height: el.clientHeight };
}

/** Moves the scroll animations by hand in browsers that can't tie them to scrolling, such as iPhones before iOS 26 */
export function ScrollMotion() {
  const path = usePathname();
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()") || matchMedia("(prefers-reduced-motion: reduce)").matches || !document.getAnimations) return;
    const root = document.documentElement;
    root.dataset.scroll = "js"; // styles.css now holds these animations paused, each one second long
    let frame = 0;
    const move = () => {
      frame = 0;
      const v = innerHeight;
      for (const [selector, range] of PARTS) for (const el of document.querySelectorAll(selector)) {
        const { top, height } = box(el), [start, end] = range(height, v);
        const p = Math.min(1, Math.max(0, (v - top - start) / (end - start || 1)));
        if (moved.get(el) === p) continue;
        moved.set(el, p);
        for (const a of el.getAnimations({ subtree: selector === ".procession" })) if ("animationName" in a) a.currentTime = p * 1000;
      }
    };
    const moved = new WeakMap<Element, number>();
    const soon = () => { frame ||= requestAnimationFrame(move); };
    const grown = new ResizeObserver(soon); // pictures and answers change the page's length
    grown.observe(document.body);
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    move();
    return () => {
      cancelAnimationFrame(frame); grown.disconnect();
      removeEventListener("scroll", soon); removeEventListener("resize", soon);
      delete root.dataset.scroll;
    };
  }, [path]);
  return null;
}
