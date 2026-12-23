"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import cloud from "d3-cloud";
import { termLabel, type RankedPaper } from "../lib/papers";
import { formatAuthors, formatDate } from "../lib/format";
import { TeX } from "./TeX";

type Word = { id: string; text: string; n: number; size: number };

const MIN_PX = 13;
const MAX_PX = 42;

export function TermCloud({ papers }: { papers: RankedPaper[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [placed, setPlaced] = useState<(Word & { x: number; y: number })[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  const terms = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of papers) for (const t of p.hits) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [papers]);

  const height = width < 520 ? 360 : Math.round(Math.min(Math.max(width * 0.3, 280), 330));
  const max = terms[0]?.[1] ?? 1;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let live = true;
    const top = width < 520 ? 28 : MAX_PX;
    const size = (n: number) => (max <= 1 ? top : MIN_PX + (top - MIN_PX) * Math.sqrt((n - 1) / (max - 1)));
    let current: ReturnType<typeof cloud<Word>> | null = null;
    // O d3-cloud descarta as palavras que não cabem; se faltar alguma, refaz tudo menor.
    const draw = (scale: number) => {
      current = cloud<Word>()
        .size([width, height])
        .words(terms.map(([id, n]) => ({ id, n, text: termLabel(id), size: Math.max(10, size(n) * scale) })))
        .padding(5)
        .rotate(0)
        .font("Inter Variable")
        .fontWeight(500)
        .fontSize(d => d.size)
        .spiral("archimedean")
        .random(() => 0.5) // mesma disposição a cada visita
        .on("end", words => {
          if (!live) return;
          if (words.length < terms.length && scale > 0.5) draw(scale * 0.9);
          else setPlaced(words);
        });
      current.start();
    };
    // Sem a fonte carregada, as medidas sairiam erradas e as palavras, sobrepostas.
    document.fonts.load('500 20px "Inter Variable"').finally(() => live && draw(1));
    return () => {
      live = false;
      current?.stop();
    };
  }, [terms, width, height, max]);

  const active = selected && terms.some(([t]) => t === selected) ? selected : null;
  const works = active ? papers.filter(p => p.hits.includes(active)) : [];
  const toggle = (id: string) => setSelected(active === id ? null : id);

  return (
    <div className="kw">
      <div className="kw-cloud" ref={host}>
        {width > 0 && (
          <svg className="kw-svg" viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
            <g transform={`translate(${width / 2},${height / 2})`}>
              {placed.map(d => (
                <text
                  key={d.id}
                  className={"kw-word" + (active === d.id ? " is-active" : active ? " is-dimmed" : "")}
                  textAnchor="middle"
                  transform={`translate(${d.x},${d.y})`}
                  style={{ fontSize: d.size, opacity: 0.55 + 0.45 * (d.n / max) }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={active === d.id}
                  aria-label={`${d.text}, ${d.n} ${d.n === 1 ? "trabalho" : "trabalhos"}`}
                  onClick={() => toggle(d.id)}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(d.id);
                    }
                  }}
                >
                  {d.text}
                </text>
              ))}
            </g>
          </svg>
        )}
      </div>
      <p className="kw-status" aria-live="polite">
        {active ? (
          <>
            <strong>{works.length}</strong> {works.length === 1 ? "trabalho" : "trabalhos"} com {termLabel(active)}.{" "}
            <button className="text-button" onClick={() => setSelected(null)}>Limpar</button>
          </>
        ) : terms.length ? (
          "Selecione um termo para listar os trabalhos correspondentes."
        ) : (
          "Nenhum termo do perfil apareceu na consulta atual."
        )}
      </p>
      {active && (
        <ul className="biblist">
          {works.map(p => (
            <li key={p.id}>
              {formatAuthors(p.authors, 3).replace(/\.$/, "")}. “<a href={p.url} target="_blank" rel="noreferrer"><TeX>{p.title}</TeX></a>”.{" "}
              {p.journal && <><em>{p.journal}</em>, </>}{formatDate(p.date)}.
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
