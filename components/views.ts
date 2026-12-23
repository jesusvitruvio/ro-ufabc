export type View = "feed" | "saved" | "bulletin" | "profile" | "references" | "demo";

export const slugs: Record<View, string> = {
  feed: "",
  saved: "biblioteca",
  bulletin: "boletim",
  profile: "perfil",
  references: "referencias",
  demo: "demonstracao",
};

export const labels: Record<View, string> = {
  feed: "Publicações",
  saved: "Biblioteca",
  bulletin: "Boletim semanal",
  profile: "Perfil de pesquisa",
  references: "Referências iniciais",
  demo: "Demonstração",
};

export const href = (v: View) => "#" + slugs[v];

export function viewFromHash(hash: string): View {
  const slug = hash.replace("#", "");
  return (Object.keys(slugs) as View[]).find(v => slugs[v] === slug) ?? "feed";
}
