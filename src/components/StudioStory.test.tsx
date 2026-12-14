import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { setReducedMotion } from "../../vitest.setup";
import { StudioStory } from "./StudioStory";
import { chapters, SCREENS, SIGN_STOP, lightingAt, chapterIndex } from "@/lib/studio/timeline";

vi.mock("@/lib/studio/scene", () => ({
  createStudio: vi.fn().mockRejectedValue(new Error("WebGL unavailable")),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  setReducedMotion(false);
});

describe("Studio story", () => {
  it("starts with the room, pauses overhead and closes the window on returning home", () => {
    expect(chapters[chapterIndex(0)].id).toBe("desk");
    expect(chapters[chapterIndex(SIGN_STOP)].id).toBe("sign");
    expect(lightingAt(SIGN_STOP)).toEqual({ evening: 0, outside: 0, open: 0, overhead: 1 });
    expect(lightingAt(0.8)).toMatchObject({ outside: 1, open: 1 });
    expect(lightingAt(1)).toEqual({ evening: 1, outside: 0, open: 0, overhead: 0 });
  });

  it("keeps all six scenes in reading order and signs locally without motion", () => {
    setReducedMotion(true);
    const scroll = vi.spyOn(window, "scrollTo");
    const raf = vi.spyOn(window, "requestAnimationFrame");
    const { container } = render(<StudioStory />);
    expect(Array.from(container.querySelectorAll("h1,h2"), (el) => el.textContent)).toEqual(
      chapters.map((c) => c.title + " " + c.second),
    );
    expect(screen.getByRole("button", { name: "Sound off" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Approve this draft" }));
    expect(screen.getByRole("status")).toHaveTextContent("Nothing was sent");
    expect(screen.getByRole("button", { name: "Draft approved" })).toBeDisabled();
    expect(scroll).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
  });

  it("keeps focus at the completed draft and tabs forward without a second approval", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<StudioStory />);
    const approve = screen.getByRole("button", { name: "Approve this draft" });
    const clicks = vi.fn();
    approve.addEventListener("click", clicks);
    approve.focus();
    await user.keyboard("{Enter}");
    const status = screen.getByRole("status");
    expect(status).toHaveFocus();
    expect(status).toHaveTextContent("Draft approved. Nothing was sent.");
    expect(approve).toBeDisabled();
    approve.click();
    expect(clicks).toHaveBeenCalledTimes(1);
    expect(status).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: /follow the field notes/i })).toHaveFocus();
  });

  it("stops a fast scroll at approval, then lets the next gesture pass without approving", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(100);
    const y = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<StudioStory />);
    const fling = () => {
      fireEvent.wheel(window, { deltaY: 1300 });
      y.mockReturnValue(innerHeight * SCREENS * 0.65);
      fireEvent.scroll(window);
    };
    fling();
    expect(scroll).toHaveBeenCalledWith({ top: innerHeight * SCREENS * 0.5, behavior: "instant" });
    clock.mockReturnValue(160);
    fling();
    expect(scroll).toHaveBeenCalledTimes(2);
    clock.mockReturnValue(600);
    fling();
    expect(scroll).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Approve this draft" })).toBeEnabled();
  });

  it("lets readers skip while a touch gesture is settling", () => {
    const y = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<StudioStory />);
    fireEvent.touchMove(window);
    y.mockReturnValue(innerHeight * SCREENS * 0.7);
    fireEvent.scroll(window);
    expect(scroll).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(screen.getByRole("link", { name: "Skip story" }));
    fireEvent.scroll(window);
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it("keeps unsigned scrolling on the desk and lets manual input interrupt departure without WebGL", async () => {
    let run: FrameRequestCallback | undefined;
    let time = 1;
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
      run = fn;
      return 1;
    });
    const step = () => {
      const frame = run;
      run = undefined;
      time += 32;
      frame?.(time);
    };
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const y = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const { container } = render(<StudioStory />);
    const stage = container.querySelector("section")!;
    y.mockReturnValue(innerHeight * SCREENS * 0.92);
    await act(async () => {
      step();
    });
    expect(stage.dataset.shot).toBe("sign");
    expect(run).toBeUndefined();
    const approve = screen.getByRole("button", { name: "Approve this draft" });
    approve.focus();
    fireEvent.click(approve);
    expect(screen.getByRole("status")).toHaveFocus();
    fireEvent.wheel(window);
    act(() => {
      for (let i = 0; i < 40; i++) step();
    });
    expect(scroll).not.toHaveBeenCalled();
    expect(stage.dataset.shot).toBe("return");
    expect(screen.getByRole("group", { name: "Story controls" })).toHaveFocus();
    expect(screen.getByRole("link", { name: /follow the field notes/i })).toHaveAttribute(
      "href",
      "#field-notes",
    );
  });
});
