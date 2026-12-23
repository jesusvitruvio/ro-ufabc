"use client";
import { useEffect, useState } from "react";
import { href, labels, type View } from "./views";

const main: View[] = ["feed", "saved", "bulletin", "profile"];
const more: View[] = ["references", "demo"];

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.getAttribute("data-theme") === "dark";
  if (dark) root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", "dark");
  try {
    localStorage.setItem("ro-theme", dark ? "light" : "dark");
  } catch {}
}

export function SiteHeader({ view, saved }: { view: View; saved: number }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(false);
  useEffect(() => {
    setOpen(false);
    setSub(false);
  }, [view]);

  const link = (v: View) => (
    <li key={v}>
      <a href={href(v)} aria-current={view === v ? "page" : undefined}>
        {labels[v]}
        {v === "saved" && saved > 0 && <span className="nav-count">{saved}</span>}
      </a>
    </li>
  );

  return (
    <header className="site-header">
      <div className="bar">
        <a className="brand" href={href("feed")}>
          <span className="brand-short">RO</span>
          <span className="brand-full">Research Observatory</span>
        </a>
        <button className="nav-toggle" aria-label="Menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          ☰
        </button>
        <nav className={open ? "site-nav show" : "site-nav"} id="site-nav">
          <ul className="nav-list">
            {main.map(link)}
            <li className={sub ? "dropdown show" : "dropdown"}>
              <button className={more.includes(view) ? "parent-toggle is-current" : "parent-toggle"} aria-expanded={sub} onClick={() => setSub(!sub)}>
                Mais
              </button>
              <ul className="dropdown-content">{more.map(link)}</ul>
            </li>
          </ul>
          <div className="nav-tools">
            <button className="theme-toggle" aria-label="Alternar tema claro e escuro" title="Alternar tema claro e escuro" onClick={toggleTheme}>
              <span aria-hidden="true">◐</span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
