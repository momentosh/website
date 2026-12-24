import { preferenciasAtendidas, type Mentor, type Mentorado } from "@/lib/nota";
import { lista, termo, TEXTOS, type Idioma } from "./textos";

/** O que as figuras do post dividem: o movimento, os botões e o perfil do mentor. */
export const MOLA = { type: "spring", stiffness: 210, damping: 25 } as const;

type PerfilProps = { mentor: Mentor; mentorado: Mentorado | null; idioma: Idioma; corrido?: boolean };

/**
 * Quem é o mentor, com o que conta para a nota do mentorado escolhido aceso.
 * `corrido` junta tudo num parágrafo só, para fichas largas e baixas.
 */
export function Perfil({ mentor, mentorado, idioma, corrido = false }: PerfilProps) {
  const atendidas = mentorado ? preferenciasAtendidas(mentor, mentorado) : [];
  const linhas = [
    [
      { texto: tratamento(mentor, idioma), combina: atendidas.includes("genero_fem") || atendidas.includes("genero_masc") },
      { texto: mentor.universidade, combina: atendidas.includes("mesma_universidade") },
    ],
    [{ texto: mentor.curso, combina: atendidas.includes("mesmo_curso") }],
    mentor.interesses.map((texto) => ({ texto, combina: !!mentorado?.interesses.includes(texto) })),
    mentor.carreiras.map((texto) => ({ texto, combina: !!mentorado?.carreiras.includes(texto) })),
  ];

  return (
    <span className="mt-2 flex flex-col gap-1 text-[13px] leading-snug">
      {(corrido ? [linhas.flat()] : linhas).map((itens, i) => (
        <span key={i} className={`flex gap-x-2.5 gap-y-1 whitespace-nowrap ${corrido ? "flex-wrap" : ""}`}>
          {itens.map(({ texto, combina }) => (
            <Traco key={texto} className={mentorado && !combina ? "text-white/55" : "text-white/85"} combina={combina}>
              {termo(texto, idioma)}
            </Traco>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Fundo claro, e não só outra cor, para o destaque não depender de ver cores. */
export function Traco({ combina, className, children }: { combina: boolean; className: string; children: React.ReactNode }) {
  return (
    <span className={`-mx-1 rounded px-1 transition-colors duration-200 ${className} ${combina ? "bg-momento-light !text-momento-deep" : ""}`}>
      {children}
    </span>
  );
}

function tratamento(mentor: Mentor, idioma: Idioma): string {
  return mentor.genero === "F" ? TEXTOS[idioma].mentora : TEXTOS[idioma].mentor;
}

export function descrever(mentor: Mentor, idioma: Idioma): string {
  const perfil = TEXTOS[idioma].perfil(lista(mentor.interesses, idioma), lista(mentor.carreiras, idioma));
  return `${mentor.nome}, ${tratamento(mentor, idioma)}, ${termo(mentor.curso, idioma)}, ${mentor.universidade}. ${perfil}`;
}

export function Botao({ principal = false, onClick, children }: { principal?: boolean; onClick: () => void; children: React.ReactNode }) {
  const cores = principal
    ? "border-momento-brand bg-momento-brand text-white hover:border-momento-mid hover:bg-momento-mid"
    : "border-black/15 bg-white text-momento-dark hover:border-momento-brand";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-5 py-2.5 text-[15px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-momento-brand ${cores}`}
    >
      {children}
    </button>
  );
}
