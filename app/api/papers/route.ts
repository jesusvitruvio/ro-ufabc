import { crossrefQueries, searchPhrases } from "../../../lib/content";
import { mergePapers, type Paper, type Status } from "../../../lib/papers";

const quoted = searchPhrases.map(phrase => `"${phrase}"`);

const clean = (text?: string) =>
  (text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

async function request(url: string, params: Record<string, string>) {
  const res = await fetch(url + "?" + new URLSearchParams(params), {
    headers: { Accept: "application/json, application/atom+xml, text/xml", "User-Agent": "ResearchObservatory/1.0" },
    signal: AbortSignal.timeout(17000),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res;
}

async function arxiv(since: string): Promise<Paper[]> {
  const compact = (day: string) => day.replace(/-/g, "");
  const today = new Date().toISOString().slice(0, 10);
  const res = await request("https://export.arxiv.org/api/query", {
    search_query: `(${quoted.map(phrase => "all:" + phrase).join(" OR ")}) AND submittedDate:[${compact(since)}0000 TO ${compact(today)}2359]`,
    max_results: "80",
    sortBy: "submittedDate",
    sortOrder: "descending",
  });
  const xml = await res.text();
  if (!xml.includes("<feed")) throw new Error("Resposta inesperada");

  const tag = (text: string, name: string) => clean(text.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]);

  return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)]
    .map(([, entry]): Paper => {
      const id = tag(entry, "id").replace(/^https?:\/\/arxiv\.org\/abs\//, "").replace(/v\d+$/, "");
      return {
        id: "arxiv:" + id,
        title: tag(entry, "title"),
        authors: [...entry.matchAll(/<author>([\s\S]*?)<\/author>/g)].map(([, author]) => tag(author, "name")),
        date: tag(entry, "published").slice(0, 10),
        abstract: tag(entry, "summary"),
        url: "https://arxiv.org/abs/" + id,
        source: ["arXiv"],
        kind: "Preprint",
        arxiv: id,
        doi: tag(entry, "arxiv:doi") || undefined,
        origin: "Consulta ao vivo",
      };
    })
    .filter(paper => paper.arxiv && paper.title && paper.date);
}

async function inspire(since: string): Promise<Paper[]> {
  const res = await request("https://inspirehep.net/api/literature", {
    q: `(${quoted.join(" or ")}) and date >= ${since}`,
    sort: "mostrecent",
    size: "80",
  });
  const data = await res.json();

  return (data.hits?.hits || []).map((hit: any): Paper => {
    const meta = hit.metadata || {};
    const arxivId = meta.arxiv_eprints?.[0]?.value;
    const journal = meta.publication_info?.[0]?.journal_title;
    return {
      id: arxivId ? "arxiv:" + arxivId : "inspire:" + hit.id,
      title: clean(meta.titles?.[0]?.title),
      authors: (meta.authors || []).map((author: any) => author.full_name),
      date: (meta.preprint_date || meta.earliest_date || hit.created || "").slice(0, 10),
      abstract: clean(meta.abstracts?.[0]?.value),
      url: "https://inspirehep.net/literature/" + hit.id,
      source: ["INSPIRE-HEP"],
      kind: journal ? "Artigo publicado" : arxivId ? "Preprint" : "Registro bibliográfico",
      doi: meta.dois?.[0]?.value,
      arxiv: arxivId,
      journal,
      origin: "Consulta ao vivo",
    };
  });
}

async function crossrefQuery(query: string, since: string): Promise<Paper[]> {
  const res = await request("https://api.crossref.org/works", {
    "query.bibliographic": query,
    filter: `from-pub-date:${since},type:journal-article`,
    rows: "20",
    sort: "relevance",
  });
  const data = await res.json();

  return (data.message?.items || []).map((item: any): Paper => {
    const date: number[] = item.published?.["date-parts"]?.[0] || item.issued?.["date-parts"]?.[0] || [];
    return {
      id: "doi:" + item.DOI,
      title: clean(item.title?.[0]),
      authors: (item.author || []).map((author: any) => [author.given, author.family].filter(Boolean).join(" ")),
      date: date.map(part => String(part).padStart(2, "0")).join("-"),
      abstract: clean(item.abstract),
      url: "https://doi.org/" + item.DOI,
      source: ["Crossref"],
      kind: "Artigo publicado",
      doi: item.DOI,
      journal: item["container-title"]?.[0],
      origin: "Consulta ao vivo",
    };
  });
}

async function crossref(since: string) {
  const results = await Promise.allSettled(crossrefQueries.map(query => crossrefQuery(query, since)));
  const answered = results.filter(result => result.status === "fulfilled");
  if (!answered.length) throw new Error("Crossref indisponível");
  return answered.flatMap(result => result.value);
}

export async function GET(req: Request) {
  const days = Math.min(365, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 90));
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  const names = ["arXiv", "INSPIRE-HEP", "Crossref"];
  const results = await Promise.allSettled([arxiv(since), inspire(since), crossref(since)]);
  const found = results.map(result => (result.status === "fulfilled" ? result.value : []));
  const status: Status[] = results.map((result, i) => ({ name: names[i], ok: result.status === "fulfilled", count: found[i].length }));

  return Response.json(
    { papers: mergePapers(found.flat()), status, updated: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
