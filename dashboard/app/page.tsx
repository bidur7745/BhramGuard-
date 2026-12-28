"use client";

import { useEffect, useRef } from "react";
import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
import { Footer } from "@/components/footer";
import { Deception } from "@/components/deception";
import { Inspection } from "@/components/inspection";

export default function Home() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;
    let hasMouse = false;

    const paint = () => {
      frame = 0;
      const enabled = hasMouse && !reduced.matches;
      const hit = enabled ? document.elementFromPoint(x, y) : null;
      cursor.style.transform = `translate3d(${x - 15}px, ${y - 15}px, 0)`;
      cursor.style.display = enabled ? "block" : "none";
      cursor.style.opacity = enabled && hit ? "1" : "0";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      // Use the actual input, not the device's primary-pointer media query.
      // Touchscreen laptops can report a coarse pointer while using a mouse.
      hasMouse = event.pointerType === "mouse";
      schedule();
    };
    const hide = () => {
      hasMouse = false;
      schedule();
    };
    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget) hide();
    };
    const visibility = () => {
      if (document.hidden) hide();
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", move, { passive: true });
    document.addEventListener("pointerout", leave);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", hide);
    window.addEventListener("blur", hide);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", move);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", hide);
      window.removeEventListener("blur", hide);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <>
      <div ref={cursorRef} className="cursor-halo" aria-hidden="true" />
      <a className="skip-link" href="#main" tabIndex={0}>
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Deception />
        <Inspection />
      </main>
      <Footer />
    </>
  );
}
