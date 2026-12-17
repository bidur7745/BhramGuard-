"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const element = hero.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let x = 0;
    let y = 0;
    let px = 0;
    let py = 0;
    let inside = false;

    const paint = () => {
      frame = 0;
      const canTrack = pointer.matches && !reduced.matches && inside;
      const scroll = reduced.matches ? 0 : Math.min(window.scrollY, 700);
      element.style.setProperty("--tilt-x", `${canTrack ? -y * 5 : 0}deg`);
      element.style.setProperty("--tilt-y", `${canTrack ? x * 7 : 0}deg`);
      element.style.setProperty("--scroll-depth", `${scroll * 0.075}px`);
      element.style.setProperty("--cursor-x", `${px}px`);
      element.style.setProperty("--cursor-y", `${py}px`);
      element.style.setProperty("--cursor-visible", canTrack ? "1" : "0");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      px = event.clientX - rect.left;
      py = event.clientY - rect.top;
      x = px / rect.width - 0.5;
      y = py / rect.height - 0.5;
      inside = event.pointerType !== "touch";
      schedule();
    };
    const leave = () => {
      inside = false;
      schedule();
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    pointer.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
      pointer.removeEventListener("change", schedule);
    };
  }, []);

  function showPreview() {
    setRevealed(true);
    preview.current?.focus({ preventScroll: true });
    preview.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "nearest",
    });
  }

  return (
    <section ref={hero} id="home" className="hero" aria-labelledby="hero-title">
      <div className="hero-atmosphere" aria-hidden="true" />
      <div className="cursor-halo" aria-hidden="true" />
      <div className="shell hero-grid">
        <div className="hero-copy">
          <p className="intro">
            <span className="intro-line" />A clearer view of what’s behind the
            link.
          </p>
          <h1 id="hero-title">
            Not everything
            <br />
            is what it
            <br />
            <span className="headline-last">seems.</span>
          </h1>
          <p className="hero-description">
            A familiar sender. An urgent message. A link that looks almost
            right. BhramGuard is being built to help you spot phishing before
            you click.
          </p>
          <div className="hero-actions">
            <button
              className="button-primary"
              type="button"
              onClick={showPreview}
            >
              Explore a sample scan
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M7 17 17 7M7 7h10v10"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
            <a className="quiet-link" href="#release">
              About the extension
            </a>
          </div>
          <p className="availability">
            <span className="status-dot" />
            Browser extension in development
          </p>
        </div>

        <div className="hero-stage">
          <div className="orbit orbit-one" aria-hidden="true" />
          <div className="orbit orbit-two" aria-hidden="true" />
          <div className="stage-coordinate" aria-hidden="true">
            <span />
            Look a little closer
          </div>
          <div className="lens-plane">
            <Image
              className="hero-lens"
              src="/images/bhramguard-scan-lens-v1.png"
              alt=""
              width={1254}
              height={1254}
              sizes="(max-width: 760px) 95vw, 55vw"
              preload
            />
          </div>
          <div
            ref={preview}
            id="scan-preview"
            className={`scan-preview ${revealed ? "is-revealed" : ""}`}
            tabIndex={-1}
            aria-label="Illustrative scan preview"
          >
            <div className="preview-top">
              <span className="preview-icon" aria-hidden="true">
                ⌁
              </span>
              <span>Message inspection</span>
              <span className="example-label">Example</span>
            </div>
            <p className="sample-message">
              “Your account will be suspended.
              <br />
              <span>Verify your password immediately.</span>”
            </p>
            <div className="preview-result" aria-live="polite">
              {revealed ? (
                <>
                  <span className="warning-mark" aria-hidden="true">
                    !
                  </span>
                  <div>
                    <strong>Pause before you act</strong>
                    <p>Urgency and a request for your password.</p>
                  </div>
                </>
              ) : (
                <>
                  <span className="sample-dot" />
                  <p>A familiar message. A reason to look closer.</p>
                </>
              )}
            </div>
            <button
              className="preview-toggle"
              type="button"
              onClick={() => setRevealed(!revealed)}
            >
              {revealed ? "Reset example" : "Reveal warning signs"}
              <span aria-hidden="true">{revealed ? "↺" : "+"}</span>
            </button>
          </div>
          <p className="stage-caption">
            Illustrative preview · No live scan is performed
          </p>
        </div>
      </div>
      <div className="shell hero-baseline">
        <p>
          One extra moment.
          <br />
          <strong>A more informed click.</strong>
        </p>
        <div
          className="capabilities"
          aria-label="Planned scanning capabilities"
        >
          <span>Messages</span>
          <span>Links</span>
          <span>Webpages</span>
        </div>
        <a className="scroll-link" href="#release">
          Meet BhramGuard<span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
