import { isValidElement } from "react";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import { estilos } from "@/components/Texto";
import Nota from "./figuras/Nota";
import Parear from "./figuras/Parear";
import Solver from "./figuras/Solver";
import type { Idioma } from "./figuras/textos";

/**
 * O corpo de um post: o markdown do `Texto` mais fórmulas e figuras.
 *
 * Componente de servidor de propósito. O KaTeX transforma a fórmula em HTML no
 * build, e só as figuras viram JavaScript no navegador.
 *
 * Uma figura entra no markdown como bloco de código com a linguagem `figura` e o
 * nome dela. Nome errado falha o build, como frontmatter errado.
 */
const FIGURAS: Record<string, React.ComponentType<{ idioma: Idioma }>> = {
  nota: Nota,
  parear: Parear,
  solver: Solver,
};

const componentes = (idioma: Idioma) => ({
  ...estilos,
  pre: (props: React.ComponentProps<"pre">) => {
    const codigo = props.children;

    if (isValidElement<{ className?: string; children?: unknown }>(codigo) && codigo.props.className === "language-figura") {
      const nome = String(codigo.props.children).trim();
      const Figura = FIGURAS[nome];
      if (!Figura) throw new Error(`Figura desconhecida no post: \`${nome}\`.`);
      return <Figura idioma={idioma} />;
    }

    return estilos.pre(props);
  },
});

export default function CorpoDoPost({ idioma, children }: { idioma: Idioma; children: string }) {
  return (
    <div className="[&_.katex-display]:my-8 [&_.katex-display]:text-[1.1em] md:[&_.katex-display]:text-[1.25em] [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-2 [&_.katex]:text-momento-deep">
      <Markdown components={componentes(idioma)} remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {children}
      </Markdown>
    </div>
  );
}
