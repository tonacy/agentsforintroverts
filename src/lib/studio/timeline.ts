export const chapters = [
  { id: "desk", title: "You make the work.", second: "We’ll take it from here.", detail: "", start: 0 },
  {
    id: "discover",
    title: "You’ve already done",
    second: "the interesting part.",
    detail: "A voice note, a sketch, a commit. Your agents start with what you made today.",
    start: 0.145,
  },
  {
    id: "assemble",
    title: "Your work, ready",
    second: "to meet the world.",
    detail: "Your agents turn the notes into a draft. You can trace each line back to its source.",
    start: 0.292,
  },
  {
    id: "sign",
    title: "Nothing leaves",
    second: "without you.",
    detail: "If a single word changes after you approve it, your agents ask again.",
    start: 0.425,
  },
  {
    id: "fly",
    title: "Not everyone.",
    second: "The right people.",
    detail: "A writer, a designer and a fellow maker. Three people who’d want to hear from you.",
    start: 0.58,
  },
  {
    id: "return",
    title: "Your work keeps moving.",
    second: "You keep making.",
    detail: "A question, a reply, an invitation. Three loose pages for tomorrow.",
    start: 0.89,
  },
] as const;

export function chapterIndex(p: number) {
  return Math.max(
    0,
    chapters.findLastIndex(({ start }) => p >= start),
  );
}

// The unmarked page is the end of the short version. Its position in pixels
// stays fixed when the reader signs and the rest of the track opens up.
export const SIGN_STOP = 0.55;
export const SCREENS = 8;

export function ease(a: number, b: number, p: number) {
  const t = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function mix(a: number, b: number, p: number) {
  return a + (b - a) * p;
}

export function lightingAt(p: number) {
  return {
    evening: ease(0.61, 0.91, p),
    open: ease(0.55, 0.64, p) * (1 - ease(0.93, 1, p)),
    overhead: ease(0.06, 0.23, p) * (1 - ease(0.55, 0.64, p)),
    outside: ease(0.635, 0.754, p) * (1 - ease(0.83, 0.956, p)),
  };
}
