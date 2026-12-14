import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "studio.css"), "utf8");

function rgba(hex: string) {
  return hex.match(/[\da-f]{2}/gi)!.map((pair) => parseInt(pair, 16));
}

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Bound the contrast at the edge of each text area even over a white frame.
function shadedStop(selector: string, color: RegExp) {
  const rule = css.split("}").find((block) => block.includes(selector) && block.includes("linear-gradient"))!;
  const [, shade, position] = rule.match(/(#[\da-f]{8})\s+(\d+)%/i)!;
  const [r, g, b, alpha] = rgba(shade);
  const backing = [r, g, b].map((c) => 255 + (c - 255) * (alpha / 255));
  const foreground = rgba(css.match(color)![1]);
  const contrast = (luminance(foreground) + 0.05) / (luminance(backing) + 0.05);
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  return Number(position);
}

it("keeps the flight gradient dark through the last line of copy", () => {
  const stop = shadedStop(".studio__scene--fly .studio__copy::before", /--cream:\s*(#\w+)/);
  expect(stop).toBeGreaterThanOrEqual(77);
});

it("darkens the lower gradient before it reaches the story controls", () => {
  const stop = shadedStop(".studio__pin::after", /\.studio__cue\s*\{[^}]*?color:\s*(#\w+)/);
  expect(stop).toBeLessThanOrEqual(93);
});

it("shades the approved status over the bright portrait frame before flight", () => {
  const portrait = css.split("@media screen and (max-aspect-ratio: 11/10) and (prefers-reduced-motion: no-preference)")[1];
  expect(portrait?.split("}")[0]).toContain(".studio__choice button:disabled + small");
  expect(portrait?.split("}")[0]).toContain("text-shadow: 0 1px 4px #27190c, 0 0 2px #27190c");
});
