"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { combinacoesValidas, somaDasNotas } from "@/lib/nota";
import { Botao, MOLA } from "./comum";
import { formatarNota, MENTORADOS, MENTORES, NOTAS, VAGAS } from "./elenco";

/**
 * "Procure a melhor soma": a grade de notas da fórmula, com a turma do `Parear`.
 *
 * Cada linha é um mentorado e recebe um mentor; cada coluna tem as vagas dele. À
 * direita, uma barra por combinação válida, que cresce quando é testada.
 *
 * A figura testa uma a uma, e o texto do post diz que o HiGHS não faz isso. Ela
 * mostra o que é procurado, não como o solver procura.
 */

type Escolhas = (number | null)[];

const NENHUMA: Escolhas = MENTORADOS.map(() => null);

/** Giradas porque a melhor é a primeira da ordem natural, e aí não há busca. */
const VALIDAS = girar(combinacoesValidas(MENTORADOS.length, VAGAS), 5);
const SOMAS = VALIDAS.map((combinacao) => somaDasNotas(NOTAS, combinacao));
const MAIOR_SOMA = Math.max(...SOMAS);
const POSSIVEIS = MENTORES.length ** MENTORADOS.length;

const PASSO_MS = 550;

export default function Solver() {
  const [marcadas, setMarcadas] = useState<Escolhas>(NENHUMA);
  const [testadasAntes, setTestadas] = useState<number[]>([]);
  const [passo, setPasso] = useState<number | null>(null);

  useEffect(() => {
    if (passo === null) return;
    const espera = setTimeout(() => {
      if (passo < VALIDAS.length - 1) {
        setPasso(passo + 1);
        return;
      }
      setTestadas(VALIDAS.map((_, i) => i));
      setMarcadas(VALIDAS[SOMAS.indexOf(MAIOR_SOMA)]);
      setPasso(null);
    }, PASSO_MS);
    return () => clearTimeout(espera);
  }, [passo]);

  const tocando = passo !== null;
  const escolhas: Escolhas = tocando ? VALIDAS[passo] : marcadas;
  const testadas = tocando ? VALIDAS.slice(0, passo + 1).map((_, i) => i) : testadasAntes;

  const usadas = MENTORES.map((_, m) => escolhas.filter((e) => e === m).length);
  const lotado = usadas.findIndex((n, m) => n > VAGAS[m]);
  const atual = indiceDa(escolhas);
  const melhor = testadas.length === 0 ? null : testadas.reduce((a, b) => (SOMAS[b] > SOMAS[a] ? b : a));
  const testouTudo = testadas.length === VALIDAS.length;
  const soma = escolhas.reduce<number>((total, m, j) => (m === null ? total : total + NOTAS[j][m]), 0);

  function mostrar(novas: Escolhas) {
    setPasso(null);
    setMarcadas(novas);
    const indice = indiceDa(novas);
    setTestadas(indice < 0 || testadas.includes(indice) ? testadas : [...testadas, indice]);
  }

  function recomecar() {
    setPasso(null);
    setMarcadas(NENHUMA);
    setTestadas([]);
  }

  let mensagem: string;
  if (tocando) mensagem = `Testando ${passo + 1} de ${VALIDAS.length}. A melhor até agora soma ${formatarNota(SOMAS[melhor ?? 0])}.`;
  else if (lotado >= 0) mensagem = `${MENTORES[lotado].nome} passou das vagas, então esta combinação não vale.`;
  else if (testouTudo) mensagem = `Das ${VALIDAS.length} combinações que valem, a melhor soma ${formatarNota(MAIOR_SOMA)}.`;
  else if (atual >= 0) mensagem = `Vale, e soma ${formatarNota(SOMAS[atual])}. Você testou ${testadas.length} de ${VALIDAS.length}.`;
  else mensagem = `Há ${POSSIVEIS} combinações possíveis, e só ${VALIDAS.length} respeitam as vagas.`;

  return (
    <figure className="my-10 overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-soft md:-mx-6">
      <figcaption className="flex items-baseline justify-between gap-4 px-4 pt-5 md:px-6">
        <span className="font-display text-[22px] leading-tight tracking-[-0.01em] text-black">Procure a melhor soma</span>
        <button
          type="button"
          onClick={recomecar}
          className="shrink-0 text-sm text-neutral-500 underline-offset-4 hover:text-momento-brand hover:underline"
        >
          Recomeçar
        </button>
      </figcaption>
      <p
        aria-live={tocando ? "off" : "polite"}
        className={`min-h-12 px-4 pt-1 text-[15px] md:min-h-0 md:px-6 ${lotado >= 0 ? "text-[#b04427]" : "text-neutral-600"}`}
      >
        {mensagem}
      </p>

      <div className="grid gap-8 px-4 pb-6 pt-4 md:grid-cols-[1.15fr_1fr] md:px-6">
        <div>
          <div className="grid grid-cols-[72px_1fr] items-end">
            <span />
            <div className="grid grid-cols-3 pb-2 text-center">
              {MENTORES.map((mentor, m) => (
                <span key={mentor.nome}>
                  <span className="block text-[15px] font-bold leading-tight text-black">{mentor.nome}</span>
                  <span className={`text-[13px] tabular-nums ${usadas[m] > mentor.vagas ? "font-bold text-[#b04427]" : "text-neutral-500"}`}>
                    {usadas[m]} de {mentor.vagas} {mentor.vagas === 1 ? "vaga" : "vagas"}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {MENTORADOS.map((pessoa, j) => (
              <div key={pessoa.nome} role="group" aria-label={pessoa.nome} className="grid grid-cols-[72px_1fr] items-center">
                <span className="flex items-center gap-2 text-[15px] text-black">
                  <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: pessoa.cor }} />
                  {pessoa.nome}
                </span>
                <div className="relative grid grid-cols-3 rounded-lg bg-momento-lightest">
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1/3 rounded-lg"
                    style={{ backgroundColor: pessoa.cor }}
                    initial={false}
                    animate={{ x: `${(escolhas[j] ?? 0) * 100}%`, opacity: escolhas[j] === null ? 0 : 1 }}
                    transition={{ ...MOLA, stiffness: 420, damping: 34 }}
                  />
                  {MENTORES.map((mentor, m) => (
                    <button
                      key={mentor.nome}
                      type="button"
                      aria-pressed={escolhas[j] === m}
                      aria-label={`${pessoa.nome} com ${mentor.nome}, nota ${formatarNota(NOTAS[j][m])}`}
                      onClick={() => mostrar(escolhas.map((e, i) => (i === j ? (e === m ? null : m) : e)))}
                      className={`relative h-12 rounded-lg text-[16px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-momento-brand ${
                        escolhas[j] === m ? "font-bold text-white" : "text-neutral-700 hover:bg-momento-light/60"
                      }`}
                    >
                      {formatarNota(NOTAS[j][m])}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 flex items-baseline justify-between text-[15px] text-neutral-600">
            Soma
            <strong className={`text-[20px] tabular-nums ${lotado >= 0 ? "text-neutral-400 line-through" : "text-black"}`}>{formatarNota(soma)}</strong>
          </p>
        </div>

        <div className="flex flex-col">
          <span className="text-[15px] font-bold leading-tight text-black">As {VALIDAS.length} combinações que valem</span>
          <span className="text-[13px] text-neutral-500">Toque em uma barra para ver</span>
          <div className="mt-4 flex h-44 items-stretch gap-1 border-b border-black/15 md:h-auto md:flex-1">
            {VALIDAS.map((combinacao, i) => {
              const testada = testadas.includes(i);
              return (
                <button
                  key={combinacao.join()}
                  type="button"
                  aria-pressed={atual === i}
                  aria-label={testada ? `Combinação ${i + 1}, soma ${formatarNota(SOMAS[i])}` : `Testar a combinação ${i + 1}`}
                  onClick={() => mostrar(combinacao)}
                  className="group relative flex-1 rounded-t focus-visible:outline-2 focus-visible:outline-momento-brand"
                >
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 rounded-t bg-black/10 group-hover:bg-momento-accent" />
                  <motion.span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 rounded-t transition-colors ${
                      i === melhor ? "bg-momento-deep" : atual === i ? "bg-momento-brand" : "bg-momento-light group-hover:bg-momento-accent"
                    }`}
                    initial={false}
                    animate={{ height: testada ? `${(SOMAS[i] / MAIOR_SOMA) * 86}%` : "0%" }}
                    transition={MOLA}
                  />
                  {i === melhor && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute left-1/2 -translate-x-1/2 text-[13px] font-bold tabular-nums text-black"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{ bottom: `calc(${(SOMAS[i] / MAIOR_SOMA) * 86}% + 4px)` }}
                    >
                      {formatarNota(SOMAS[i])}
                    </motion.span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-black/[0.08] px-4 py-5 md:px-6">
        <Botao
          principal={!tocando}
          onClick={() => {
            if (tocando) {
              mostrar(escolhas);
              return;
            }
            setPasso(0);
          }}
        >
          {tocando ? "Parar" : testouTudo ? "Assistir de novo" : "Assistir à busca"}
        </Botao>
      </div>
    </figure>
  );
}

function indiceDa(escolhas: Escolhas): number {
  return VALIDAS.findIndex((combinacao) => combinacao.every((m, j) => m === escolhas[j]));
}

function girar<T>(lista: T[], n: number): T[] {
  return [...lista.slice(n), ...lista.slice(0, n)];
}
