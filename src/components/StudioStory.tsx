"use client";

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { followProgress } from "@/lib/stage-progress";
import { chapterIndex, chapters, ease, mix, SCREENS, SIGN_STOP } from "@/lib/studio/timeline";
import { roomTone } from "@/lib/studio/sound";
import type { Studio } from "@/lib/studio/scene";
import "./studio.css";

const Crossing = lazy(() => import("./Crossing").then((m) => ({ default: m.Crossing })));
const subscribe = () => () => {};
const showExperiment = () => new URLSearchParams(window.location.search).get("hero") === "3d";

export function Opening() {
  const legacy = useSyncExternalStore(subscribe, showExperiment, () => false);
  return legacy ? (
    <Suspense fallback={null}>
      <Crossing />
    </Suspense>
  ) : (
    <StudioStory />
  );
}

export function StudioStory() {
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sign = useRef<(() => void) | null>(null);
  const focusConfirmation = useRef(false);
  const confirmation = useRef<HTMLElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const tone = useRef<ReturnType<typeof roomTone> | null>(null);
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const [signed, setSigned] = useState(false);
  const [chapter, setChapter] = useState(0);

  useLayoutEffect(() => {
    if (signed && focusConfirmation.current) confirmation.current?.focus({ preventScroll: true });
  }, [signed]);

  useEffect(() => {
    const section = track.current!;
    const surface = canvas.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let inView = true;
    let loading = false;
    let failed = false;
    let scene: Studio | undefined;
    let raf = 0;
    let previous = 0;
    let time = 0;
    let ink = 0;
    let marked = false;
    let position = -1;
    let start = 0;
    let length = 1;
    let active = 0;
    let launch = false;
    let flight: { from: number; elapsed: number } | undefined;

    // Absorb the tail of a fast gesture once the finished draft is in view.
    // A fresh gesture, reversing direction, and link navigation stay native.
    let lastY = window.scrollY;
    let lastInput = -Infinity;
    let holdUntil = 0;
    let caught = false;

    function onInput(event: WheelEvent | TouchEvent | KeyboardEvent | PointerEvent) {
      cancelLaunch();
      const now = performance.now();
      const forward =
        ("deltaY" in event && event.deltaY > 0) ||
        event.type === "touchmove" ||
        ("key" in event && ["ArrowDown", "PageDown", " "].includes(event.key));
      if (!forward || (caught && now - lastInput > 200)) holdUntil = 0;
      lastInput = forward ? now : -Infinity;
    }

    function onScroll() {
      const y = window.scrollY;
      const now = performance.now();
      const entry = start + length * chapters[3].start;
      // Leave a little pinned travel after the stop for small momentum deltas.
      const stop = Math.round(start + length * 0.5);
      if (y < entry) {
        caught = false;
        holdUntil = 0;
      } else if (lastY < entry && now - lastInput < 400 && !marked && !reduced.matches) {
        holdUntil = now + 1600;
      }
      if (y < lastY || marked || reduced.matches) holdUntil = 0;
      lastY = y;
      if (y > stop && now < holdUntil) {
        caught = true;
        lastY = stop;
        window.scrollTo({ top: stop, behavior: "instant" });
      }
      request();
    }

    function request() {
      if (!raf && !disposed && !document.hidden && inView && !reduced.matches) {
        raf = requestAnimationFrame(tick);
      }
    }
    function measure() {
      const top = section.getBoundingClientRect().top + window.scrollY;
      const travel = (surface.clientHeight || innerHeight) * SCREENS;
      if (start !== top || length !== travel) {
        lastY = window.scrollY;
        holdUntil = 0;
        start = top;
        length = travel;
      }
      scene?.resize();
      position = -1;
      request();
    }
    function tick(now: number) {
      raf = 0;
      const dt = previous ? Math.min(48, now - previous) : 16;
      previous = now;
      // Only the signature starts a guided flight. Any manual input gives the
      // reader the camera back immediately.
      if (flight) {
        flight.elapsed += dt;
        const t = ease(0, 3100, flight.elapsed);
        window.scrollTo({ top: mix(flight.from, start + length * 0.8, t), behavior: "instant" });
        if (t === 1) flight = undefined;
      }
      if (marked && ink < 1) ink = Math.min(1, ink + dt / 920);
      const target = Math.min(
        marked && ink === 1 ? 1 : SIGN_STOP,
        Math.max(0, (window.scrollY - start) / length),
      );
      position = followProgress(position, target, dt);
      const index = chapterIndex(position);
      if (index !== active) {
        // The confirmation is about to disappear. Leave focus alone if the reader moved on.
        if (document.activeElement === confirmation.current) {
          controls.current?.focus({ preventScroll: true });
        }
        active = index;
        setChapter(active);
      }
      if (ink === 1 && launch) {
        launch = false;
        if (position >= chapters[3].start && position < 0.6) {
          flight = { from: window.scrollY, elapsed: 0 };
        }
      }
      time += dt / 1000;
      if (scene) {
        try {
          scene.render(position, time, ink);
          if (section.dataset.ready !== "true") section.dataset.ready = "true";
        } catch {
          fallback();
        }
      }
      // Freeze on the decision. With still illustrations there's no idle loop.
      const moving = scene && (index !== 3 || (marked && position >= SIGN_STOP));
      if (moving || flight || target !== position || (marked && ink < 1)) request();
      else previous = 0;
    }

    async function load() {
      if (scene || loading || failed || reduced.matches || !inView) return;
      loading = true;
      try {
        const { createStudio } = await import("@/lib/studio/scene");
        if (disposed || reduced.matches) return;
        const built = await createStudio(surface);
        if (disposed || reduced.matches || failed) {
          built.dispose();
          return;
        }
        scene = built;
        measure();
      } catch {
        failed = true;
        section.dataset.ready = "false";
      } finally {
        loading = false;
      }
    }
    function visibility() {
      cancelAnimationFrame(raf);
      raf = 0;
      previous = 0;
      if (!inView || document.hidden || reduced.matches) {
        if (!inView) cancelLaunch();
        tone.current?.pause();
        return;
      }
      if (tone.current) void tone.current.play();
      void load();
      request();
    }
    function preference() {
      if (reduced.matches) {
        if (tone.current) {
          tone.current.stop();
          tone.current = null;
          setSound(false);
        }
        scene?.dispose();
        scene = undefined;
        section.dataset.ready = "false";
        cancelLaunch();
        ink = marked ? 1 : 0;
      }
      measure();
      visibility();
    }
    function contextLost(event: Event) {
      event.preventDefault();
      fallback();
    }
    function fallback() {
      scene?.dispose();
      scene = undefined;
      failed = true;
      section.dataset.ready = "false";
    }
    sign.current = () => {
      if (marked) return;
      marked = true;
      setSigned(true);
      if (reduced.matches) ink = 1;
      else launch = true;
      request();
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            visibility();
          });
    observer?.observe(section);
    preference();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchmove", onInput, { passive: true });
    window.addEventListener("keydown", onInput);
    window.addEventListener("pointerdown", onInput);
    function cancelLaunch() {
      launch = false;
      flight = undefined;
    }
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", preference);
    surface.addEventListener("webglcontextlost", contextLost);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchmove", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("pointerdown", onInput);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", preference);
      surface.removeEventListener("webglcontextlost", contextLost);
      scene?.dispose();
      tone.current?.stop();
      tone.current = null;
    };
  }, []);

  function advance() {
    const section = track.current!;
    const goal = chapter === 0 ? 0.225 : 1;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + canvas.current!.clientHeight * SCREENS * goal, behavior: "smooth" });
  }

  async function toggleSound() {
    if (tone.current) {
      tone.current.stop();
      tone.current = null;
      setSound(false);
    } else {
      try {
        const audio = roomTone();
        tone.current = audio;
        await audio.play();
        if (tone.current === audio) setSound(true);
      } catch {
        tone.current?.stop();
        tone.current = null;
        setSoundError(true);
      }
    }
  }

  return (
    <section
      className="studio"
      ref={track}
      data-shot={chapters[chapter].id}
      style={{ "--screens": (signed ? 1 : SIGN_STOP) * SCREENS } as React.CSSProperties}
      aria-label="A day with your agents"
    >
      <div className="studio__pin">
        <canvas className="studio__world" aria-hidden="true" ref={canvas} />
        <div className="studio__grain" aria-hidden="true" />
        <div className="studio__light" aria-hidden="true" />
        {chapters.map(({ id, title, second, detail }, i) => {
          const Heading = i === 0 ? "h1" : "h2";
          return (
            <div key={id} className={`studio__scene studio__scene--${id}`} data-active={chapter === i}>
              <div className="studio__still" aria-hidden="true" />
              <div className="studio__copy">
                <Heading>
                  {title} <em>{second}</em>
                </Heading>
                {detail && <p>{detail}</p>}
                {id === "sign" && (
                  <div className="studio__choice">
                    <button
                      type="button"
                      onClick={(event) => {
                        focusConfirmation.current = document.activeElement === event.currentTarget;
                        sign.current?.();
                      }}
                      disabled={signed}
                      aria-describedby="studio-demo"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        aria-hidden="true"
                      >
                        <path d="M3 21 15 9M6 18C4 7 12 3 21 3c0 10-6 16-15 15ZM11 14h6" />
                      </svg>
                      {signed ? "Draft approved" : "Approve this draft"}
                    </button>
                    <small id="studio-demo" role="status" ref={confirmation} tabIndex={-1}>
                      {signed && <span className="sr-only">Draft approved. </span>}
                      {signed ? "Nothing was sent." : "This preview won’t send anything."}
                    </small>
                  </div>
                )}
                {id === "return" && (
                  <a className="studio__follow" href="#field-notes">
                    Follow the field notes ↓
                  </a>
                )}
              </div>
            </div>
          );
        })}
        <div className="studio__controls" ref={controls} role="group" aria-label="Story controls" tabIndex={-1}>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            disabled={soundError}
            className="studio__sound"
          >
            <span aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            {soundError ? "Sound unavailable" : sound ? "Sound on" : "Sound off"}
          </button>
          {(chapter === 0 || chapters[chapter].id === "fly") && (
            <button type="button" className="studio__cue" onClick={advance}>
              {chapter === 0 ? "Scroll to explore" : "Return to the desk"} <span aria-hidden="true">↓</span>
            </button>
          )}
          {chapter !== chapters.length - 1 && (
            <a href="#field-notes">
              Skip story <span aria-hidden="true">↘</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
