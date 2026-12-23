import type { Paper } from "./papers";

// Expressões exatas buscadas no arXiv e no INSPIRE-HEP.
export const searchPhrases = [
  "quantum field theory in curved spacetime",
  "killing horizon",
  "hadamard states",
  "hawking radiation",
  "algebraic quantum field theory",
  "semiclassical gravity",
  "black hole thermodynamics",
];

// O Crossref não busca expressões exatas; cada linha é uma consulta.
export const crossrefQueries = [
  "quantum field theory curved spacetime Hadamard",
  "Killing horizons Hawking radiation",
  "semiclassical gravity algebraic quantum field theory",
];

// Termos em minúsculas e no singular: o plural já é encontrado, e listar os dois contaria em dobro.
export const topics = [
  {
    name: "QFT em espaços curvos",
    weight: 5,
    terms: ["curved spacetime", "curved space-time", "quantum field", "hadamard", "klein-gordon", "renormalized stress", "locally covariant"],
  },
  {
    name: "Horizontes de Killing",
    weight: 5,
    terms: ["killing horizon", "bifurcate horizon", "hawking radiation", "unruh effect", "horizon quantization", "hartle-hawking", "surface gravity"],
  },
  {
    name: "Gravitação",
    weight: 3,
    terms: ["black hole", "semiclassical gravity", "backreaction", "general relativity", "gravitational", "spacetime"],
  },
  {
    name: "Física matemática",
    weight: 4,
    terms: ["algebraic quantum field", "microlocal", "wave front", "modular theory", "lorentzian", "globally hyperbolic", "operator algebra", "hadamard"],
  },
];

// Como o termo aparece na tela, quando não basta a inicial maiúscula.
export const termLabels: Record<string, string> = {
  "algebraic quantum field": "Algebraic QFT",
  "renormalized stress": "Renormalized stress tensor",
  "operator algebra": "Operator algebras",
  "black hole": "Black holes",
  "killing horizon": "Killing horizons",
  "klein-gordon": "Klein–Gordon",
  "hartle-hawking": "Hartle–Hawking",
  "quantum field": "Quantum fields",
  "bifurcate horizon": "Bifurcate horizons",
};

const reference = (arxiv: string, date: string, title: string, authors: string[], abstract: string): Paper => ({
  id: "arxiv:" + arxiv,
  title,
  authors,
  date,
  abstract,
  url: "https://arxiv.org/abs/" + arxiv,
  source: ["arXiv"],
  kind: "Preprint",
  arxiv,
  origin: "Referência verificada",
});

export const references: Paper[] = [
  reference(
    "2610.27359",
    "2026-10-19",
    "Two routes to the Hadamard condition",
    ["Eleanor March"],
    "Examina duas justificativas físicas para a condição de Hadamard em teoria quântica de campos em espaço-tempo curvo, incluindo o princípio de equivalência e a definição de observáveis renormalizados.",
  ),
  reference(
    "2609.13358",
    "2026-09-11",
    "Hadamard states for spacetimes with timelike boundaries",
    ["Alessandro Pietro Contini", "Alexander Strohmaier"],
    "Trata da existência de estados Hadamard quaselivres puros para o campo de Klein–Gordon com condições de Dirichlet em variedades globalmente hiperbólicas com bordo temporal, usando análise microlocal.",
  ),
  reference(
    "2606.22767",
    "2026-06-22",
    "Why Hadamard states?",
    ["Eleanor March"],
    "Discussão crítica da motivação para estados Hadamard e sua relação com a existência de produtos de operadores em uma álgebra de observáveis de campos quânticos.",
  ),
  reference(
    "1602.00930",
    "2016-02-02",
    "Hadamard states on Lorentzian manifolds of bounded geometry",
    ["Christian Gérard", "Omar Oulghazi", "Michał Wrochna"],
    "Construção e estudo de estados Hadamard para campos de Klein–Gordon em variedades lorentzianas de geometria limitada.",
  ),
];

const demoPaper = (id: string, title: string, abstract: string): Paper => ({
  id,
  title,
  authors: ["Autor fictício"],
  date: "",
  abstract,
  url: "",
  source: ["Demonstração"],
  kind: "Simulado",
  origin: "Demonstração",
});

export const demo: Paper[] = [
  demoPaper(
    "demo-1",
    "Quantum field quantization on bifurcate Killing horizons (exemplo fictício)",
    "Exemplo de cartão para uma pesquisa sobre Killing horizons, Hawking radiation, quantum field theory e Hadamard states. Este trabalho não existe.",
  ),
  demoPaper(
    "demo-2",
    "Microlocal analysis of quantum states (exemplo fictício)",
    "Exemplo de uma classificação temática baseada em microlocal analysis e algebraic quantum field theory. Este trabalho não existe.",
  ),
];
