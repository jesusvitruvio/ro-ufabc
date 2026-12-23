import { termLabels, topics } from "./content";

export type Paper = {
  id: string;
  title: string;
  authors: string[];
  date: string;
  abstract: string;
  url: string;
  source: string[];
  kind: string;
  doi?: string;
  arxiv?: string;
  journal?: string;
  origin: "Consulta ao vivo" | "Referência verificada" | "Demonstração";
};

export type RankedPaper = Paper & { score: number; hits: string[]; groups: string[] };

export type Status = { name: string; ok: boolean; count: number };

export const termLabel = (term: string) => termLabels[term] ?? term[0].toUpperCase() + term.slice(1);

/** Soma o peso de cada termo encontrado, com peso triplo no título. */
export function rank(paper: Paper, active: string[]): RankedPaper {
  const title = paper.title.toLowerCase();
  const abstract = paper.abstract.toLowerCase();
  const hits = new Set<string>();
  const groups: string[] = [];
  let points = 0;

  for (const topic of topics) {
    const found = topic.terms.filter(term => title.includes(term) || abstract.includes(term));
    if (found.length) groups.push(topic.name);
    if (!active.includes(topic.name)) continue;
    for (const term of found) {
      hits.add(term);
      points += topic.weight * (title.includes(term) ? 3 : 1);
    }
  }
  return { ...paper, score: Math.min(100, points * 2), hits: [...hits], groups };
}

const plainTitle = (paper: Paper) => paper.title.toLowerCase().replace(/[^a-z0-9]/g, "");

const isDuplicate = (a: Paper, b: Paper) =>
  (a.doi && a.doi.toLowerCase() === b.doi?.toLowerCase()) || (a.arxiv && a.arxiv === b.arxiv) || plainTitle(a) === plainTitle(b);

/** Junta os registros do mesmo trabalho vindos de fontes diferentes. */
export function mergePapers(papers: Paper[]) {
  const merged: Paper[] = [];
  for (const paper of papers) {
    if (!paper.title || !paper.id) continue;
    const old = merged.find(other => isDuplicate(paper, other));
    if (!old) {
      merged.push({ ...paper });
      continue;
    }
    old.source = [...new Set([...old.source, ...paper.source])];
    old.abstract ||= paper.abstract;
    old.doi ||= paper.doi;
    old.arxiv ||= paper.arxiv;
    old.journal ||= paper.journal;
    if (paper.kind === "Artigo publicado") old.kind = paper.kind;
  }
  return merged;
}
