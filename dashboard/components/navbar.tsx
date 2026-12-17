"use client";

import { useRef, useState } from "react";
import { Brand } from "./brand";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="nav-shell shell">
        <Brand />
        <button
          ref={toggle}
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
          <span aria-hidden="true">{open ? "×" : "+"}</span>
        </button>
        <nav
          id="main-navigation"
          className={`navigation ${open ? "is-open" : ""}`}
          aria-label="Main navigation"
        >
          <a href="#home" onClick={() => setOpen(false)}>
            Overview
          </a>
          <a href="#scan-preview" onClick={() => setOpen(false)}>
            Scan preview
          </a>
          <a
            className="nav-release"
            href="#release"
            onClick={() => setOpen(false)}
          >
            <span className="status-dot" />
            Extension coming soon
          </a>
        </nav>
      </div>
    </header>
  );
}
