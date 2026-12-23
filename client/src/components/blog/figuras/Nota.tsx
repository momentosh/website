"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { criterios, nota, PESOS, type Criterio, type Mentorado, type Preferencia } from "@/lib/nota";
import { Botao, MOLA, Perfil, Traco } from "./comum";
import { formatarNota, MENTORES } from "./elenco";

/**
 * "Preencha a inscrição": o leitor é o mentorado e vê a nota se formar.
 *
 * A barra de cada mentor tem quatro trechos com a largura do peso de cada
 * critério, e cada um enche conforme o que foi marcado. Os mentores se reordenam
 * pela nota. "Assistir à simulação" percorre o `ROTEIRO`, que muda a mesma
 * inscrição que os botões mudam.
 */

type Inscricao = Pick<Mentorado, "interesses" | "carreiras" | "preferencias" | "mentorPreferido">;

const VAZIA: Inscricao = { interesses: [], carreiras: [], preferencias: [] };

const AREAS = ["Backend", "Frontend", "Dados", "IA"];
const MAX_AREAS = 3;
const CAMINHOS = ["startup", "big tech", "pesquisa"];
const PREFERENCIAS: { valor: Preferencia; texto: string }[] = [
  { valor: "genero_fem", texto: "uma mentora" },
  { valor: "mesma_universidade", texto: "da minha universidade" },
  { valor: "mesmo_curso", texto: "do meu curso" },
];

const CRITERIOS: { id: Criterio; cor: string }[] = [
  { id: "mentorPreferido", cor: "#fdf4e5" },
  { id: "preferencias", cor: "#d3bdf7" },
  { id: "interesses", cor: "#f0a58f" },
  { id: "carreira", cor: "#7cc4bd" },
];

const PASSO_MS = 3000;

/** Conferir as frases ao mudar o elenco: elas dizem quem sobe e quem desce. */
const ROTEIRO: { inscricao: Inscricao; frase: string }[] = [
  {
    inscricao: { ...VAZIA, interesses: ["Backend"] },
    frase: "Backend é o primeiro interesse. Davi e Nina atendem.",
  },
  {
    inscricao: { ...VAZIA, interesses: ["Backend", "Dados"] },
    frase: "Dados vem em segundo e pesa menos. Só Davi cobre os dois.",
  },
  {
    inscricao: { ...VAZIA, interesses: ["Backend", "Dados"], carreiras: ["startup"] },
    frase: "Startup todos têm, então ninguém se distancia.",
  },
  {
    inscricao: { interesses: ["Backend", "Dados"], carreiras: ["startup"], preferencias: ["mesma_universidade"] },
    frase: "Mesma universidade vale até 30%. Nina passa à frente.",
  },
  {
    inscricao: {
      interesses: ["Backend", "Dados"],
      carreiras: ["startup"],
      preferencias: ["mesma_universidade"],
      mentorPreferido: "Rita",
    },
    frase: "Pedir a Rita pelo nome vale 50%. Ela sai do último lugar para o primeiro.",
  },
];

export default function Nota() {
  const [marcada, setMarcada] = useState<Inscricao>(VAZIA);
  const [passo, setPasso] = useState<number | null>(null);
  const [assistiu, setAssistiu] = useState(false);

  useEffect(() => {
    if (passo === null) return;
    const espera = setTimeout(() => {
      if (passo < ROTEIRO.length - 1) {
        setPasso(passo + 1);
        return;
      }
      setMarcada(ROTEIRO[passo].inscricao);
      setAssistiu(true);
      setPasso(null);
    }, PASSO_MS);
    return () => clearTimeout(espera);
  }, [passo]);

  const tocando = passo !== null;
  const inscricao = tocando ? ROTEIRO[passo].inscricao : marcada;
  const voce: Mentorado = { nome: "Você", curso: "Engenharia", universidade: "USP", ...inscricao };
  const vazia = nadaMarcado(inscricao);

  const ranking = MENTORES.map((mentor) => ({ mentor, total: nota(mentor, voce) })).sort((a, b) => b.total - a.total);

  function marcar(mudanca: Partial<Inscricao>) {
    setPasso(null);
    setAssistiu(false);
    setMarcada({ ...inscricao, ...mudanca });
  }

  function recomecar() {
    setPasso(null);
    setAssistiu(false);
    setMarcada(VAZIA);
  }

  let mensagem: string;
  if (tocando) mensagem = ROTEIRO[passo].frase;
  else if (assistiu) mensagem = "Agora mude o que quiser e veja o que acontece.";
  else if (vazia) mensagem = "Você estuda Engenharia na USP. O que procura em um mentor?";
  else if (ranking[0].total - ranking[1].total < 1e-9) mensagem = `Empate na frente, com ${formatarNota(ranking[0].total)}.`;
  else mensagem = `Sua maior nota é com ${ranking[0].mentor.nome}: ${formatarNota(ranking[0].total)}.`;

  return (
    <figure className="my-10 overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-soft md:-mx-6">
      <figcaption className="flex items-baseline justify-between gap-4 px-4 pt-5 md:px-6">
        <span className="font-display text-[22px] leading-tight tracking-[-0.01em] text-black">Preencha a inscrição</span>
        <button
          type="button"
          onClick={recomecar}
          className="shrink-0 text-sm text-neutral-500 underline-offset-4 hover:text-momento-brand hover:underline"
        >
          Recomeçar
        </button>
      </figcaption>
      <p aria-live="polite" className="min-h-12 px-4 pt-1 text-[15px] text-neutral-600 md:min-h-0 md:px-6">
        {mensagem}
      </p>

      <div className="grid gap-6 px-4 pb-6 pt-4 md:grid-cols-[250px_1fr] md:px-6">
        <div className="order-2 flex flex-col gap-4 md:order-1 md:gap-5">
          <Pergunta criterio="interesses" titulo="Interesses" dica="na ordem">
            {AREAS.map((area) => {
              const ordem = inscricao.interesses.indexOf(area);
              return (
                <Opcao
                  key={area}
                  marcada={ordem >= 0}
                  desabilitada={ordem < 0 && inscricao.interesses.length >= MAX_AREAS}
                  onClick={() => marcar({ interesses: alternar(inscricao.interesses, area) })}
                >
                  {ordem >= 0 && <span className="mr-1 tabular-nums opacity-80">{ordem + 1}</span>}
                  {area}
                </Opcao>
              );
            })}
          </Pergunta>

          <Pergunta criterio="carreira" titulo="Carreira">
            {CAMINHOS.map((caminho) => (
              <Opcao
                key={caminho}
                marcada={inscricao.carreiras.includes(caminho)}
                onClick={() => marcar({ carreiras: alternar(inscricao.carreiras, caminho) })}
              >
                {caminho}
              </Opcao>
            ))}
          </Pergunta>

          <Pergunta criterio="preferencias" titulo="Preferências">
            {PREFERENCIAS.map(({ valor, texto }) => (
              <Opcao
                key={valor}
                marcada={inscricao.preferencias.includes(valor)}
                onClick={() => marcar({ preferencias: alternar(inscricao.preferencias, valor) })}
              >
                {texto}
              </Opcao>
            ))}
          </Pergunta>

          <Pergunta criterio="mentorPreferido" titulo="Mentor preferido">
            {MENTORES.map(({ nome }) => (
              <Opcao
                key={nome}
                marcada={inscricao.mentorPreferido === nome}
                onClick={() => marcar({ mentorPreferido: inscricao.mentorPreferido === nome ? undefined : nome })}
              >
                {nome}
              </Opcao>
            ))}
          </Pergunta>
        </div>

        {/* No celular o ranking vem antes, para a nota mudar à vista de quem marca. */}
        <ol className="order-1 flex flex-col gap-2 md:order-2 md:gap-3">
          {ranking.map(({ mentor, total }) => {
            const valores = criterios(mentor, voce);
            return (
              <motion.li key={mentor.nome} layout="position" transition={MOLA} className="rounded-md bg-momento-deep px-3 pb-3 pt-2.5 text-white">
                <span className="flex items-baseline justify-between">
                  <Traco className="text-[17px] font-bold leading-tight" combina={inscricao.mentorPreferido === mentor.nome}>
                    {mentor.nome}
                  </Traco>
                  <span className="text-[17px] font-bold tabular-nums">{formatarNota(total)}</span>
                </span>

                <span className="mt-2 flex gap-0.5">
                  {CRITERIOS.map(({ id, cor }) => (
                    <span key={id} style={{ width: `${PESOS[id] * 100}%` }}>
                      <span className="block h-2.5 overflow-hidden rounded-[2px] bg-white/15">
                        <motion.span
                          className="block h-full origin-left"
                          style={{ backgroundColor: cor }}
                          initial={false}
                          animate={{ scaleX: valores[id] }}
                          transition={MOLA}
                        />
                      </span>
                      <span className={`mt-1 block text-[12px] leading-none tabular-nums ${valores[id] > 0 ? "text-white/85" : "text-white/40"}`}>
                        <span className="sr-only">{TITULOS[id]}: </span>
                        {formatarNota(PESOS[id] * valores[id])}
                      </span>
                    </span>
                  ))}
                </span>

                <span className="hidden md:block">
                  <Perfil mentor={mentor} mentorado={vazia ? null : voce} corrido />
                </span>
              </motion.li>
            );
          })}
        </ol>
      </div>

      <div className="border-t border-black/[0.08] px-4 py-5 md:px-6">
        <Botao
          principal={!tocando}
          onClick={() => {
            if (tocando) {
              marcar({});
              return;
            }
            setPasso(0);
          }}
        >
          {tocando ? "Parar" : assistiu ? "Assistir de novo" : "Assistir à simulação"}
        </Botao>
      </div>
    </figure>
  );
}

const TITULOS: Record<Criterio, string> = {
  mentorPreferido: "Mentor preferido",
  preferencias: "Preferências",
  interesses: "Interesses",
  carreira: "Carreira",
};

function Pergunta({ criterio, titulo, dica, children }: { criterio: Criterio; titulo: string; dica?: string; children: React.ReactNode }) {
  const cor = CRITERIOS.find(({ id }) => id === criterio)?.cor;

  return (
    <fieldset>
      <legend className="flex w-full items-center gap-2 text-[15px] text-black">
        <span aria-hidden="true" className="h-3 w-3 rounded-[2px] border border-black/20" style={{ backgroundColor: cor }} />
        <span className="font-bold">{titulo}</span>
        {dica && <span className="text-[13px] text-neutral-500">{dica}</span>}
        <span className="ml-auto text-[13px] tabular-nums text-neutral-500">{PESOS[criterio] * 100}%</span>
      </legend>
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

type OpcaoProps = { marcada: boolean; desabilitada?: boolean; onClick: () => void; children: React.ReactNode };

function Opcao({ marcada, desabilitada = false, onClick, children }: OpcaoProps) {
  return (
    <motion.button
      type="button"
      aria-pressed={marcada}
      disabled={desabilitada}
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      className={`rounded-full border px-3 py-1.5 text-[14px] leading-tight transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-momento-brand ${
        marcada
          ? "border-momento-mid bg-momento-mid text-white"
          : "border-black/15 bg-white text-neutral-700 enabled:hover:border-momento-brand"
      }`}
    >
      {children}
    </motion.button>
  );
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((i) => i !== item) : [...lista, item];
}

function nadaMarcado({ interesses, carreiras, preferencias, mentorPreferido }: Inscricao): boolean {
  return interesses.length + carreiras.length + preferencias.length === 0 && !mentorPreferido;
}
