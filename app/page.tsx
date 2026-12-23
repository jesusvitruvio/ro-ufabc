"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PaperItem } from "../components/PaperItem";
import { SiteHeader } from "../components/SiteHeader";
import { TermCloud } from "../components/TermCloud";
import { href, labels, viewFromHash, type View } from "../components/views";
import { bibtex, download, formatDate, formatMonth, isSame, isoDay, paperKey } from "../lib/format";
import { demo, references, topics } from "../lib/content";
import { mergePapers, rank, type Paper, type RankedPaper, type Status } from "../lib/papers";

const SOURCES = [
  ["arXiv", "https://arxiv.org"],
  ["INSPIRE-HEP", "https://inspirehep.net"],
  ["Crossref", "https://search.crossref.org"],
] as const;
const KINDS = ["Preprint", "Artigo publicado", "Registro bibliográfico"];
const PERIODS: [number, string][] = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [365, "1 ano"]];
const PAGE = 18;
const HIGH = 60;
const ALL_TOPICS = topics.map(t => t.name);
const NO_FILTERS = { query: "", topic: "Todos", source: "Todas", kind: "Todos", onlyHigh: false };

const intro: Partial<Record<View, string>> = {
  saved: "Trabalhos guardados para leitura e citação.",
  bulletin: "Trabalhos dos últimos sete dias que tocam o perfil, por ordem de relevância.",
  references: "Trabalhos reais, escolhidos de antemão e conferidos no arXiv. Não vêm da consulta atual.",
};

const plural = (n: number) => `${n} ${n === 1 ? "trabalho" : "trabalhos"}`;

export default function Home() {
  const [view, setView] = useState<View>("feed");
  const [papers, setPapers] = useState<Paper[]>([]);
  const [saved, setSaved] = useState<Paper[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const [active, setActive] = useState(ALL_TOPICS);
  const [status, setStatus] = useState<Status[]>([]);
  const [updated, setUpdated] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState("relevance");
  const [days, setDays] = useState(90);
  const [limit, setLimit] = useState(PAGE);
  const [panel, setPanel] = useState(false);
  const lastRequest = useRef(0);

  const { query, topic, source, kind, onlyHigh } = filters;
  const filtering = query || topic !== "Todos" || source !== "Todas" || kind !== "Todos" || onlyHigh;
  const setFilter = (change: Partial<typeof NO_FILTERS>) => setFilters(old => ({ ...old, ...change }));

  // Estado guardado no navegador

  useEffect(() => {
    try {
      const get = (k: string) => JSON.parse(localStorage.getItem("ro-" + k) || "null");
      setSaved(get("saved") || []);
      setRead(get("read") || []);
      setActive(get("topics") || ALL_TOPICS);
      const cache = get("cache");
      if (cache) {
        setPapers(cache.papers || []);
        setUpdated(cache.updated || "");
        setStatus(cache.status || []);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("ro-saved", JSON.stringify(saved));
      localStorage.setItem("ro-read", JSON.stringify(read));
      localStorage.setItem("ro-topics", JSON.stringify(active));
    } catch {}
  }, [saved, read, active, hydrated]);

  // Navegação por endereço

  useEffect(() => {
    const apply = () => {
      setView(viewFromHash(location.hash));
      setFilters(NO_FILTERS);
      setPanel(false);
      window.scrollTo(0, 0);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  useEffect(() => {
    document.title = view === "feed" ? "Research Observatory" : labels[view] + " · Research Observatory";
  }, [view]);

  useEffect(() => setLimit(PAGE), [view, filters, sort]);

  // Consulta às fontes

  const refresh = useCallback(async (d: number) => {
    const request = ++lastRequest.current;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/papers?days=" + d);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = (await res.json()) as { papers: Paper[]; status: Status[]; updated: string };
      if (request !== lastRequest.current) return; // já há uma consulta mais nova
      setStatus(data.status || []);
      if (!data.status?.some(s => s.ok)) {
        setError("Nenhuma das três fontes respondeu. A lista abaixo é a da última consulta, se houver uma.");
        return;
      }
      const next = mergePapers(data.papers || []);
      setPapers(next);
      setUpdated(data.updated);
      try {
        localStorage.setItem("ro-cache", JSON.stringify({ papers: next, updated: data.updated, status: data.status }));
      } catch {}
    } catch {
      if (request === lastRequest.current) setError("Não foi possível consultar as fontes. Tente atualizar daqui a pouco.");
    } finally {
      if (request === lastRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hydrated) refresh(90);
  }, [hydrated, refresh]);

  // Listas

  const today = isoDay();
  const weekStart = isoDay(new Date(Date.now() - 7 * 86400000));

  const ranked = useMemo<RankedPaper[]>(
    () => papers.map(p => rank(p, active)).filter(p => p.score > 0),
    [papers, active],
  );

  // O Crossref registra a data do fascículo, que pode estar no futuro.
  const weekly = useMemo(
    () => ranked.filter(p => p.date.length === 10 && p.date >= weekStart && p.date <= today).sort((a, b) => b.score - a.score),
    [ranked, weekStart, today],
  );

  const pool = useMemo<RankedPaper[]>(() => {
    if (view === "bulletin") return weekly;
    if (view === "feed" || view === "profile") return ranked;
    return (view === "saved" ? saved : view === "references" ? references : demo).map(p => rank(p, active));
  }, [view, ranked, weekly, saved, active]);

  // Tudo menos o tema, para que as etiquetas mostrem quantos trabalhos cada um traria.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool.filter(
      p =>
        (!q || [p.title, p.abstract, ...p.authors, p.doi || "", p.arxiv || ""].join(" ").toLowerCase().includes(q)) &&
        (source === "Todas" || p.source.includes(source)) &&
        (kind === "Todos" || p.kind === kind) &&
        (!onlyHigh || p.score >= HIGH),
    );
  }, [pool, query, source, kind, onlyHigh]);

  const visible = useMemo(
    () =>
      filtered
        .filter(p => topic === "Todos" || p.groups.includes(topic))
        .sort((a, b) =>
          sort === "recent" ? b.date.localeCompare(a.date)
          : sort === "title" ? a.title.localeCompare(b.title)
          : b.score - a.score || b.date.localeCompare(a.date),
        ),
    [filtered, topic, sort],
  );

  // Em ordem cronológica, a lista ganha um título por mês.
  const sections = useMemo(() => {
    const shown = visible.slice(0, limit);
    if (sort !== "recent") return [{ title: "", items: shown }];
    const out: { title: string; items: RankedPaper[] }[] = [];
    for (const p of shown) {
      const title = formatMonth(p.date);
      if (out.at(-1)?.title !== title) out.push({ title, items: [] });
      out.at(-1)!.items.push(p);
    }
    return out;
  }, [visible, limit, sort]);

  // Ações

  const toggleSave = (p: Paper) => setSaved(old => (old.some(x => isSame(x, p)) ? old.filter(x => !isSame(x, p)) : [...old, p]));
  const toggleRead = (p: Paper) => setRead(old => (old.includes(paperKey(p)) ? old.filter(x => x !== paperKey(p)) : [...old, paperKey(p)]));
  const toggleTopic = (name: string) => setActive(old => (old.includes(name) ? old.filter(x => x !== name) : [...old, name]));

  const report = () =>
    `# Research Observatory: boletim semanal\nPeríodo: ${formatDate(weekStart)} a ${formatDate(today)}\n` +
    `Consulta: ${updated ? new Date(updated).toLocaleString("pt-BR") : "não realizada"}\n` +
    `Fontes: ${status.map(s => `${s.name} (${s.ok ? "consultada" : "indisponível"})`).join(", ")}\n\n` +
    weekly
      .slice(0, 20)
      .map(p => `## ${p.title}\n${p.authors.join(", ")} · ${p.date} · Relevância temática: ${p.score}/100\n${p.url}\nTermos: ${p.hits.join(", ")}\n\n${p.abstract || "Resumo não fornecido pela fonte."}\n`)
      .join("\n");

  // Partes da página

  const live = view === "feed" || view === "bulletin";
  const side = (
    <aside className="side">
      <button className="side-toggle" aria-expanded={panel} onClick={() => setPanel(!panel)}>
        <span>{live ? "Fontes e filtros" : "Filtros"}</span>
        <span>{panel ? "Fechar" : "Abrir"}</span>
      </button>
      <div className={panel ? "side-panel show" : "side-panel"}>
        {live && (
          <>
            <div className="section-head">
              <h2>Fontes</h2>
              <button className="text-button" disabled={loading} onClick={() => refresh(days)}>{loading ? "Consultando…" : "Atualizar"}</button>
            </div>
            <dl className="rows">
              {SOURCES.map(([name, url]) => {
                const s = status.find(x => x.name === name);
                return (
                  <div key={name}>
                    <dt><a href={url} target="_blank" rel="noreferrer">{name}</a></dt>
                    <dd className={s && !s.ok ? "failed" : undefined}>{!s ? "–" : s.ok ? s.count : "sem resposta"}</dd>
                  </div>
                );
              })}
            </dl>
            <p className="side-note">
              {updated
                ? "Última consulta em " + new Date(updated).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) + "."
                : "Nenhuma consulta concluída ainda."}
            </p>
          </>
        )}
        {view === "feed" && (
          <>
            <div className="section-head"><h2>Resumo</h2></div>
            <dl className="rows">
              <div><dt>No perfil</dt><dd>{ranked.length}</dd></div>
              <div><dt>Relevância ≥ {HIGH}</dt><dd>{ranked.filter(p => p.score >= HIGH).length}</dd></div>
              <div><dt><a href={href("bulletin")}>Últimos 7 dias</a></dt><dd>{weekly.length}</dd></div>
            </dl>
          </>
        )}
        <div className="section-head"><h2>Filtros</h2></div>
        <div className="controls">
          <label>
            Ordem
            <select className="field" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="relevance">Mais relevantes</option>
              <option value="recent">Mais recentes</option>
              <option value="title">Título, A–Z</option>
            </select>
          </label>
          {view === "feed" && (
            <label>
              Período
              <select className="field" value={days} onChange={e => { const d = Number(e.target.value); setDays(d); refresh(d); }}>
                {PERIODS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
              </select>
            </label>
          )}
          {view !== "demo" && (
            <>
              <label>
                Fonte
                <select className="field" value={source} onChange={e => setFilter({ source: e.target.value })}>
                  <option>Todas</option>
                  {SOURCES.map(([n]) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <label>
                Tipo
                <select className="field" value={kind} onChange={e => setFilter({ kind: e.target.value })}>
                  <option>Todos</option>
                  {KINDS.map(k => <option key={k}>{k}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="check">
            <input type="checkbox" checked={onlyHigh} onChange={e => setFilter({ onlyHigh: e.target.checked })} />
            Só relevância ≥ {HIGH}
          </label>
        </div>
      </div>
    </aside>
  );

  const list = (
    <div className="columns">
      <section aria-label="Trabalhos">
        <input className="field search" type="search" aria-label="Buscar" placeholder="Buscar por título, autor ou termo" value={query} onChange={e => setFilter({ query: e.target.value })} />
        <div className="pub-filter">
          {["Todos", ...ALL_TOPICS].map(t => (
            <button key={t} className={topic === t ? "pub-chip is-active" : "pub-chip"} aria-pressed={topic === t} onClick={() => setFilter({ topic: t })}>
              {t} <span className="pub-count">{t === "Todos" ? filtered.length : filtered.filter(p => p.groups.includes(t)).length}</span>
            </button>
          ))}
        </div>

        {(filtering || (view === "saved" && visible.length > 0)) && (
          <p className="list-status">
            <span aria-live="polite">
              {filtering && <>{plural(visible.length)}. <button className="text-button" onClick={() => setFilters(NO_FILTERS)}>Limpar filtros</button></>}
            </span>
            {view === "saved" && visible.length > 0 && (
              <button className="text-button" onClick={() => download(visible.map(bibtex).join("\n\n"), "research-observatory.bib")}>Exportar BibTeX</button>
            )}
          </p>
        )}

        {sections.map(s => {
          const items = (
            <ul className="paper-list">
              {s.items.map(p => (
                <PaperItem
                  key={p.id}
                  paper={p}
                  saved={saved.some(x => isSame(x, p))}
                  read={read.includes(paperKey(p))}
                  onSave={() => toggleSave(papers.find(x => x.id === p.id) ?? p)}
                  onRead={() => toggleRead(p)}
                />
              ))}
            </ul>
          );
          return s.title ? <section className="pub-year" key={s.title}><h2>{s.title}</h2>{items}</section> : <div key="all">{items}</div>;
        })}

        {!visible.length && (
          <div className="empty muted">
            {loading && live ? (
              <p>Consultando arXiv, INSPIRE-HEP e Crossref…</p>
            ) : filtering ? (
              <p>Nenhum trabalho com esses filtros.</p>
            ) : view === "saved" ? (
              <p>A biblioteca está vazia. Use “Salvar” em qualquer trabalho da <a href={href("feed")}>lista de publicações</a>.</p>
            ) : view === "bulletin" ? (
              <p>Nenhum trabalho do perfil nos últimos sete dias.</p>
            ) : (
              <p>Nenhum resultado das fontes por enquanto. Enquanto isso, há as <a href={href("references")}>referências iniciais</a>.</p>
            )}
          </div>
        )}

        {visible.length > limit && (
          <p className="list-more">
            <button className="text-button" onClick={() => setLimit(l => l + PAGE)}>Mostrar mais {Math.min(PAGE, visible.length - limit)} de {visible.length - limit} restantes →</button>
          </p>
        )}
      </section>
      {side}
    </div>
  );

  const profile = (
    <>
      <div className="prose">
        <p>Os termos do perfil que aparecem na consulta atual. O tamanho é o número de trabalhos em que cada um ocorre.</p>
      </div>
      <TermCloud papers={ranked} />
      <div className="section-head">
        <h2>Linhas de pesquisa</h2>
        <button className="text-button" disabled={active.length === topics.length} onClick={() => setActive(ALL_TOPICS)}>Restaurar todas</button>
      </div>
      <div className="prose">
        <p className="muted">
          Só as linhas marcadas contam para a relevância. Cada termo encontrado soma o peso da linha, com peso triplo no título; a nota vai até 100 e não mede qualidade nem impacto.
        </p>
      </div>
      {topics.map(t => (
        <label className="research-line" key={t.name}>
          <input type="checkbox" checked={active.includes(t.name)} onChange={() => toggleTopic(t.name)} />
          <span className="research-line-name">{t.name}</span>
          <span className="research-line-weight">peso {t.weight}</span>
          <span className="research-line-terms" lang="en">{t.terms.join(", ")}</span>
        </label>
      ))}
    </>
  );

  return (
    <>
      <SiteHeader view={view} saved={saved.length} />
      <main className="wrapper">
        {view === "feed" ? (
          <div className="hero">
            <h1 className="hero-title">Research Observatory</h1>
            <p className="hero-sub">
              Publicações recentes em teoria quântica de campos em espaços-tempos curvos, horizontes de Killing, gravitação e física matemática.
            </p>
          </div>
        ) : (
          <h1 className="page-title">{labels[view]}</h1>
        )}

        {intro[view] && <div className="prose"><p>{intro[view]}</p></div>}
        {view === "bulletin" && (
          <div className="section-head">
            <h2>{formatDate(weekStart)} a {formatDate(today)}</h2>
            <button className="text-button" disabled={!weekly.length} onClick={() => download(report(), "research-observatory-boletim.md")}>Baixar em Markdown</button>
          </div>
        )}
        {view === "demo" && (
          <p className="notice">Os trabalhos abaixo são fictícios e servem só para experimentar a interface. Não podem ser salvos.</p>
        )}
        {error && (live || view === "profile") && <p className="notice" role="alert">{error}</p>}

        {view === "profile" ? profile : list}
      </main>

      <footer className="site-footer">
        <div className="bar">
          <p>
            <strong>Research Observatory</strong><br />
            Metadados de <a href="https://arxiv.org">arXiv</a>, <a href="https://inspirehep.net">INSPIRE-HEP</a> e <a href="https://www.crossref.org">Crossref</a>
          </p>
          <p className="footer-right">
            Relevância por coincidência de termos<br />
            Biblioteca e preferências ficam neste navegador
          </p>
        </div>
      </footer>
    </>
  );
}
