import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Practice } from "./Practice";

describe("Practice", () => {
  it("keeps the Field Notes caption readable on its sage background", () => {
    const theme = readFileSync(resolve(__dirname, "../app/globals.css"), "utf8");
    const css = readFileSync(resolve(__dirname, "practice.css"), "utf8");
    const colors = theme.match(/--color-[\w-]+:[^;]+;/g)?.join("\n");
    const container = document.createElement("div");
    const { getByText } = render(<Practice />, { container });
    container.querySelector("iframe")?.remove();
    document.body.append(container);
    render(<style>{`:root { ${colors} } ${css}`}</style>);

    function luminance(hex: string) {
      const [r, g, b] = hex.slice(1).match(/../g)!.map((pair) => {
        const c = parseInt(pair, 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    const note = getByText(/Quiet Desk is a local prototype/);
    const ink = luminance(getComputedStyle(note).color);
    const sage = luminance(getComputedStyle(note.closest("section")!).backgroundColor);
    expect((sage + 0.05) / (ink + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it("offers the publication signup without needing a configured Hub", () => {
    // A detached container checks our markup without fetching Substack in unit tests.
    const screen = render(<Practice />, { container: document.createElement("div") });
    expect(screen.getByTitle("Subscribe to Agents for Introverts updates"))
      .toHaveAttribute("src", "https://agentsforintroverts.substack.com/embed");
    expect(screen.getByRole("link", { name: /open signup on substack/i }))
      .toHaveAttribute("href", "https://agentsforintroverts.substack.com/subscribe");
  });

  it("links directly to Tony's publishing channels", () => {
    // A detached container checks our markup without fetching Substack in unit tests.
    const screen = render(<Practice />, { container: document.createElement("div") });
    expect(screen.getByRole("link", { name: "X" })).toHaveAttribute("href", "https://x.com/tonylongname");
    expect(screen.getByRole("link", { name: "Substack" })).toHaveAttribute("href", "https://agentsforintroverts.substack.com");
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/tonyll/");
  });
});
