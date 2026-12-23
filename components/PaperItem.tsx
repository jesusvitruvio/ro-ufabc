"use client";
import { useState } from "react";
import { termLabel, type RankedPaper } from "../lib/papers";
import { bibtex, download, formatAuthors, formatDate } from "../lib/format";
import { TeX } from "./TeX";

type Props = {
  paper: RankedPaper;
  saved: boolean;
  read: boolean;
  onSave: () => void;
  onRead: () => void;
};

export function PaperItem({ paper: p, saved, read, onSave, onRead }: Props) {
  const [open, setOpen] = useState(false);
  const isDemo = p.origin === "Demonstração";
  // Os resumos das bases são em inglês; o idioma decide a hifenização.
  const lang = p.origin === "Consulta ao vivo" ? "en" : undefined;

  return (
    <li className={read ? "paper is-read" : "paper"}>
      <div className="paper-body">
        <h3 className="paper-title" lang="en">
          {p.url ? (
            <a href={p.url} target="_blank" rel="noreferrer"><TeX>{p.title}</TeX></a>
          ) : (
            <TeX>{p.title}</TeX>
          )}
        </h3>
        <p className="paper-meta">
          {formatAuthors(p.authors)}
          <br />
          {p.journal && <><em>{p.journal}</em>, </>}
          {formatDate(p.date)} · {p.source.join(", ")}
          {p.groups.length > 0 && <> · {p.groups.join(", ")}</>}
        </p>

        {p.abstract ? (
          <p className={open ? "paper-abstract" : "paper-abstract is-clamped"} lang={lang}>
            <TeX>{p.abstract}</TeX>
          </p>
        ) : (
          <p className="paper-abstract">A fonte não forneceu resumo.</p>
        )}

        {open && (
          <div className="criteria">
            {p.hits.length ? <>Termos encontrados: {p.hits.map(termLabel).join(", ")}.</> : "Nenhum termo do perfil ativo foi encontrado."}{" "}
            A pontuação conta coincidências no título e no resumo; não avalia o trabalho.
          </div>
        )}

        <p className="paper-links">
          <button className="text-button" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Recolher" : "Resumo completo e critérios"}
          </button>
          {p.arxiv && <a href={"https://arxiv.org/pdf/" + p.arxiv} target="_blank" rel="noreferrer">PDF</a>}
          {p.doi && <a href={"https://doi.org/" + p.doi} target="_blank" rel="noreferrer">DOI</a>}
          {!isDemo && (
            <>
              <button className="text-button" onClick={() => download(bibtex(p), "artigo.bib")}>BibTeX</button>
              <button className={read ? "text-button is-on" : "text-button"} aria-pressed={read} onClick={onRead}>{read ? "Lido" : "Marcar como lido"}</button>
              <button className={saved ? "text-button is-on" : "text-button"} aria-pressed={saved} onClick={onSave}>{saved ? "Salvo" : "Salvar"}</button>
            </>
          )}
        </p>
      </div>
      <div className={p.score >= 60 ? "paper-score is-high" : "paper-score"} title="Relevância temática, de 0 a 100" aria-label={`Relevância ${p.score} de 100`}>
        {p.score}
      </div>
    </li>
  );
}
