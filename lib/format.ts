import type { Paper } from "./papers";

/** Data no fuso local, AAAA-MM-DD. */
export const isoDay = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");

export function formatDate(d: string) {
  if (!d) return "sem data";
  if (d.length === 4) return d;
  if (d.length === 7) return formatMonth(d);
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
}

export function formatMonth(d: string) {
  if (d.length < 7) return d || "Sem data";
  return new Date(d.slice(0, 7) + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

/** O INSPIRE devolve "Sobrenome, Nome"; o arXiv, "Nome Sobrenome". */
const authorName = (a: string) => {
  const parts = a.split(",").map(s => s.trim());
  return parts.length === 2 ? parts[1] + " " + parts[0] : a;
};

export function formatAuthors(authors: string[], max = 6) {
  const names = authors.map(authorName);
  if (!names.length) return "Autoria não informada";
  if (names.length > max) return names.slice(0, max).join(", ") + " et al.";
  if (names.length === 1) return names[0];
  return names.slice(0, -1).join(", ") + " e " + names[names.length - 1];
}

export const paperKey = (p: Paper) => (p.arxiv ? "arxiv:" + p.arxiv : p.doi ? "doi:" + p.doi.toLowerCase() : p.id);

export const isSame = (a: Paper, b: Paper) => paperKey(a) === paperKey(b) || a.id === b.id || a.title === b.title;

export function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function bibtex(p: Paper) {
  const type = p.kind === "Artigo publicado" ? "article" : "misc";
  const id = (p.authors[0] || "article").replace(/[^a-zA-Z]/g, "") + (p.date.slice(0, 4) || "nd") + "_" + p.id.replace(/[^a-zA-Z0-9]/g, "");
  const fields: [string, string | undefined][] = [
    ["title", p.title],
    ["author", p.authors.join(" and ")],
    ["year", p.date.slice(0, 4)],
    ["url", p.url],
    ["doi", p.doi],
    ["eprint", p.arxiv],
    ["archivePrefix", p.arxiv && "arXiv"],
    ["journal", p.journal],
  ];
  return `@${type}{${id},\n` + fields.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n") + "\n}";
}
