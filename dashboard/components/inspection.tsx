"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./inspection.module.css";

const steps = [
  {
    title: "The page looks convincing.",
    text: "A familiar layout can be copied. Appearance alone doesn’t establish trust.",
    label: "Webpage",
  },
  {
    title: "The address tells another story.",
    text: "Look at the full destination, beyond the familiar name at the start.",
    label: "Link",
  },
  {
    title: "The message adds pressure.",
    text: "An urgent demand for a password is a reason to stop and verify independently.",
    label: "Message",
  },
];

export function Inspection() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia(
      "(max-width: 900px), (max-height: 700px)",
    );
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress =
        reduced.matches || compact.matches
          ? 0
          : Math.max(0, Math.min(1, -rect.top / travel));
      element.style.setProperty("--inspection-progress", String(progress));
      setActive(Math.min(2, Math.floor(progress * 3)));
    };
    const schedule = () => {
      if (!frame && visible) frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    observer.observe(element);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    compact.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
      compact.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section
      ref={section}
      className={styles.section}
      id="beneath"
      aria-labelledby="inspection-title"
    >
      <div className={styles.sticky}>
        <div className="shell">
          <header className={styles.heading}>
            <h2 id="inspection-title">
              Look beneath
              <br />
              the surface.
            </h2>
            <p>
              One convincing story.
              <br />
              Three places to look closer.
            </p>
          </header>
          <div className={styles.layout}>
            <div
              className={styles.scene}
              aria-label="Illustrative browser inspection"
            >
              <div className={styles.guide} aria-hidden="true" />
              <article
                className={`${styles.plane} ${styles.web}`}
                aria-labelledby="web-layer-title"
              >
                <div className={styles.chrome}>
                  <span className={styles.dots} aria-hidden="true">
                    ● ● ●
                  </span>
                  <h3 id="web-layer-title">Webpage</h3>
                  <span>Example</span>
                </div>
                <div className={styles.webContent}>
                  <div className={styles.mockBrand}>
                    <span aria-hidden="true">◇</span> Account center
                  </div>
                  <p className={styles.mockTitle}>Welcome back.</p>
                  <div className={styles.mockField}>Email address</div>
                  <div className={styles.mockField}>
                    Password <span aria-hidden="true">••••••••</span>
                  </div>
                  <div className={styles.mockButton}>Continue</div>
                  <p className={styles.mockNote}>
                    Illustration only · No information is collected
                  </p>
                </div>
              </article>
              <article
                className={`${styles.plane} ${styles.link}`}
                aria-labelledby="link-layer-title"
              >
                <div className={styles.chrome}>
                  <h3 id="link-layer-title">Link destination</h3>
                  <span>Look closer</span>
                </div>
                <div className={styles.url}>
                  <span>account.example.com.</span>
                  <strong>verify.invalid</strong>
                </div>
                <p className={styles.layerNote}>
                  The destination is not example.com.
                </p>
              </article>
              <article
                className={`${styles.plane} ${styles.message}`}
                aria-labelledby="message-layer-title"
              >
                <div className={styles.chrome}>
                  <h3 id="message-layer-title">Message</h3>
                  <span>Pressure to act</span>
                </div>
                <p className={styles.messageText}>
                  “Your account will be suspended.
                  <br />
                  <mark>Verify your password immediately.</mark>”
                </p>
                <div className={styles.signal}>
                  <span aria-hidden="true">!</span> Urgency + a request for
                  credentials
                </div>
              </article>
              <div className={styles.scanLine} aria-hidden="true" />
            </div>
            <div className={styles.story}>
              <ol className={styles.steps} aria-label="Places to inspect">
                {steps.map((step, index) => (
                  <li key={step.label} data-active={active === index}>
                    <span className={styles.stepNumber} aria-hidden="true">
                      {index + 1}
                    </span>
                    <div>
                      <p className={styles.stepLabel}>{step.label}</p>
                      <h3>{step.title}</h3>
                      <p className={styles.stepText}>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className={styles.scrollHint}>
                <span aria-hidden="true">↓</span> Scroll to separate the layers
              </p>
            </div>
          </div>
          <div className={styles.bottom}>
            <p>A visual walkthrough, not a live analysis.</p>
            <div className={styles.progress} aria-hidden="true">
              <span />
            </div>
            <span>Look closer. Then decide.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
