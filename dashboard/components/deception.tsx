"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./deception.module.css";

const scenes = [
  {
    id: "impersonation",
    title: "A name you recognize.",
    category: "Impersonation",
    image: "/images/bhramguard-impersonation-v1.png",
    sample: "Support team",
    detail: "The name looks familiar. The sender may not be.",
    advice:
      "Check the full sender address. If a request is unexpected, contact the organization through a channel you already trust.",
    annotation: "A familiar name ≠ a verified sender",
  },
  {
    id: "misleading-link",
    title: "A link that looks right.",
    category: "Misleading links",
    image: "/images/bhramguard-misleading-link-v1.png",
    sample: "account.example.com.verify.invalid",
    detail: "A trusted-looking name can hide in an unrelated address.",
    advice:
      "Read the full hostname, not just the first familiar word. In this fictional example, the address ends in verify.invalid, not example.com.",
    annotation: "Look beyond the familiar words",
  },
  {
    id: "false-urgency",
    title: "A reason to rush.",
    category: "Pressure to act",
    image: "/images/bhramguard-false-urgency-v1.png",
    sample: "Verify now. Your account is at risk.",
    detail: "Pressure can make a risky request feel necessary.",
    advice:
      "Pause before sharing a password or making a payment. Open the official app or website independently to check the request.",
    annotation: "Pressure is a reason to pause",
  },
];

export function Deception() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const artwork = Array.from(
      element.querySelectorAll<HTMLElement>("[data-scene-art]"),
    );
    let frame = 0;
    let visible = false;

    const paint = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const progress = Math.max(
        -1,
        Math.min(
          1,
          (window.innerHeight / 2 - rect.top - rect.height / 2) /
            window.innerHeight,
        ),
      );
      artwork.forEach((item, index) => {
        const distance = preference.matches ? 0 : progress * (20 + index * 8);
        item.style.setProperty("--scene-y", `${distance}px`);
        item.style.setProperty(
          "--scene-rotation",
          `${preference.matches ? 0 : progress * (index - 1) * 4}deg`,
        );
      });
    };
    const schedule = () => {
      if (!frame && (visible || preference.matches))
        frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    observer.observe(element);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section
      ref={section}
      id="deception"
      className={styles.section}
      aria-labelledby="deception-title"
    >
      <div className="shell">
        <header className={styles.heading}>
          <h2 id="deception-title">
            Deception looks
            <br />
            familiar.
          </h2>
          <p>
            It rarely starts with an obvious warning.
            <br />
            Sometimes, it starts with something you trust.
          </p>
        </header>
        <div className={styles.gallery}>
          {scenes.map((scene) => (
            <article
              key={scene.id}
              className={styles.scene}
              aria-labelledby={`${scene.id}-title`}
            >
              <div className={styles.visual}>
                <div className={styles.orbit} aria-hidden="true" />
                <div className={styles.art} data-scene-art>
                  <Image
                    src={scene.image}
                    alt=""
                    width={1254}
                    height={1254}
                    sizes="(max-width: 760px) 85vw, 30vw"
                  />
                </div>
                <div className={styles.sample}>
                  <span className={styles.sampleDot} aria-hidden="true" />
                  <span>{scene.sample}</span>
                  <span className={styles.example}>Example</span>
                </div>
              </div>
              <div className={styles.caption}>
                <p className={styles.category}>{scene.category}</p>
                <h3 id={`${scene.id}-title`}>{scene.title}</h3>
                <p className={styles.description}>{scene.detail}</p>
                <details className={styles.details}>
                  <summary>
                    What to look for
                    <span aria-hidden="true" className={styles.plus}>
                      +
                    </span>
                  </summary>
                  <div className={styles.advice}>
                    <strong>{scene.annotation}</strong>
                    <p>{scene.advice}</p>
                  </div>
                </details>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.bottom}>
          <p>Familiar doesn’t always mean trustworthy.</p>
          <a href="#scan-preview">
            Take a closer look <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}
