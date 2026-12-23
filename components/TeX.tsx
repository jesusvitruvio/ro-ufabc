import katex from "katex";

// Trechos entre $…$, $$…$$, \(…\) ou \[…\] viram fórmula; no resto, saem os comandos de texto mais comuns.
const MATH = /(\$\$[\s\S]+?\$\$|\$[^$]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/;

const plain = (s: string) =>
  s
    .replace(/\\(?:emph|textit|textbf|textrm|text|mbox)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\(?:emph|textit|textbf|textrm|text|mbox)\s*\{/g, "")
    .replace(/\{\\(?:bf|it|em|rm|sl)\s+([^{}]*)\}/g, "$1")
    .replace(/\\(?:noindent|par)\b\s*/g, "")
    .replace(/\\textgreater\b/g, ">")
    .replace(/\\textless\b/g, "<")
    .replace(/\\,/g, "\u2009")
    .replace(/\\([%&_#$])/g, "$1")
    .replace(/(?<!-)---(?!-)/g, "—")
    .replace(/(?<=\S)--(?=\S)/g, "–")
    .replace(/``/g, "“")
    .replace(/''/g, "”");

function render(tex: string) {
  try {
    return katex.renderToString(tex, { throwOnError: false, errorColor: "currentColor", strict: false });
  } catch {
    return null;
  }
}

export function TeX({ children }: { children: string }) {
  return (
    <>
      {children.split(MATH).map((part, i) => {
        if (i % 2 === 0) return plain(part);
        const html = render(part.replace(/^(\$\$|\$|\\\(|\\\[)|(\$\$|\$|\\\)|\\\])$/g, ""));
        return html ? <span key={i} dangerouslySetInnerHTML={{ __html: html }} /> : part;
      })}
    </>
  );
}
