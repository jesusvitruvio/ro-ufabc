import type { Metadata } from "next";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/inter/wght-italic.css";
import "katex/dist/katex.min.css";
import "./styles/variables.css";
import "./styles/typography.css";
import "./styles/navigation.css";
import "./styles/components.css";

export const metadata: Metadata = {
  title: "Research Observatory",
  description: "Observatório bibliográfico pessoal de física teórica",
  icons: { icon: "/favicon.svg" },
};

// Aplica o tema salvo antes de a página aparecer, para não piscar.
const theme = `(function(){try{var s=localStorage.getItem("ro-theme");
if(s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.setAttribute("data-theme","dark")}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
