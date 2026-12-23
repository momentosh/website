"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { preferenciasAtendidas, type Mentor, type Mentorado } from "@/lib/nota";
import { formatarNota, GULOSO, MENTORADOS, MENTORES, NOTAS, OTIMO } from "./elenco";

/**
 * "Faça o pareamento": o leitor liga os pares e compara com o algoritmo.
 *
 * Cada mentorado tem uma ficha à esquerda e uma peça redonda que viaja até a
 * vaga do mentor. A posição da peça é um par de motion values em pixels, e a
 * linha é desenhada a partir deles; por isso arrastar, encaixar e rearranjar são
 * o mesmo movimento, sem estado de animação à parte.
 *
 * Arrastar só existe com mouse: no toque, brigaria com a rolagem da página. O
 * caminho que vale para todo mundo, teclado incluso, é escolher a ficha e depois
 * o mentor. As peças são enfeite para leitor de tela.
 *
 * Quem só quer olhar aperta "Assistir à simulação". Ela fecha os pares pela maior
 * nota e termina na combinação ótima. Enquanto toca, os pares saem de `passo`:
 * passo par mostra as notas de alguém, passo ímpar fecha o par.
 */

const ALTURA = 676;
const TOPO = 44;
const PECA = 36;
const ALTURA_FICHA = 126;
const PASSO_FICHA = 162;
const ALTURA_MENTOR = 196;
const PASSO_MENTOR = 208;

const MOLA = { type: "spring", stiffness: 210, damping: 25 } as const;

type Pares = (number | null)[];
type Ponto = { x: number; y: number };

const VAZIO: Pares = MENTORADOS.map(() => null);

const PASSO_MS = 1300;
const PAUSA_MS = 3600;
/** O passo depois do último par: a pausa antes de o algoritmo entrar. */
const PASSO_PAUSA = GULOSO.length * 2;

export default function Parear() {
  const palco = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(640);
  const [montados, setMontados] = useState<Pares>(VAZIO);
  const [selecionado, setSelecionado] = useState<number | null>(null);
  const [passo, setPasso] = useState<number | null>(null);
  const [daSimulacao, setDaSimulacao] = useState(false);
  const [vendoOtimo, setVendoOtimo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [mexeu, setMexeu] = useState(false);
  const temMouse = useTemMouse();
  const semMovimento = useReducedMotion();
  const visivel = useInView(palco, { amount: 0.5 });

  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const observador = new ResizeObserver(([entrada]) => setLargura(entrada.contentRect.width));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (passo === null) return;
    const espera = setTimeout(
      () => {
        if (passo < PASSO_PAUSA) {
          setPasso(passo + 1);
          return;
        }
        setMontados(paresAte(passo));
        setVendoOtimo(true);
        setPasso(null);
      },
      passo === PASSO_PAUSA ? PAUSA_MS : PASSO_MS,
    );
    return () => clearTimeout(espera);
  }, [passo]);

  const tocando = passo !== null;
  const meus = tocando ? paresAte(passo) : montados;
  const escolhido = tocando ? emFoco(passo) : selecionado;

  const pares: Pares = vendoOtimo ? OTIMO : meus;
  const completo = meus.every((m) => m !== null);
  const minhaSoma = somar(meus);
  const somaOtima = somar(OTIMO);
  const acertou = completo && Math.abs(minhaSoma - somaOtima) < 1e-9;
  const larguraFicha = Math.min(210, largura * 0.46);

  function escolher(j: number) {
    if (vendoOtimo || tocando) return;
    setMexeu(true);
    setAviso(null);
    setDaSimulacao(false);
    if (meus[j] !== null) {
      setMontados(meus.map((m, i) => (i === j ? null : m)));
      setSelecionado(j);
      return;
    }
    setSelecionado(escolhido === j ? null : j);
  }

  function parear(j: number, m: number) {
    if (tocando) return;
    const ocupadas = meus.filter((par, i) => par === m && i !== j).length;
    if (ocupadas >= MENTORES[m].vagas) {
      setAviso(`${MENTORES[m].nome} está sem vaga. Toque em quem está lá para liberar.`);
      return;
    }
    setAviso(null);
    setMontados(meus.map((par, i) => (i === j ? m : par)));
    setSelecionado(null);
  }

  function soltar(j: number, x: number, y: number) {
    const alvo = MENTORES.findIndex((_, m) => {
      const topo = TOPO + m * PASSO_MENTOR;
      return x > largura - larguraFicha - 24 && y > topo - 12 && y < topo + ALTURA_MENTOR + 12;
    });
    if (alvo >= 0) parear(j, alvo);
    else setMontados(meus.map((par, i) => (i === j ? null : par)));
  }

  function recomecar() {
    setMontados(VAZIO);
    setSelecionado(null);
    setPasso(null);
    setDaSimulacao(false);
    setVendoOtimo(false);
    setAviso(null);
  }

  function assistir() {
    recomecar();
    setMexeu(true);
    setDaSimulacao(true);
    setPasso(0);
  }

  /** Para onde está: quem assistia pode seguir dali com as próprias mãos. */
  function parar() {
    setMontados(meus);
    setDaSimulacao(false);
    setPasso(null);
  }

  const casa = (j: number): Ponto => ({ x: larguraFicha - PECA / 2 - 10, y: TOPO + j * PASSO_FICHA + PECA / 2 + 8 });
  const destino = (j: number): Ponto => {
    const m = pares[j];
    if (m === null) return casa(j);
    const vaga = pares.slice(0, j).filter((par) => par === m).length;
    return vagaEm(m, vaga, largura - larguraFicha);
  };

  let mensagem = aviso;
  if (!mensagem) {
    if (tocando) mensagem = narrar(passo);
    else if (vendoOtimo) mensagem = `A melhor combinação para o grupo soma ${formatarNota(somaOtima)}.`;
    else if (acertou) mensagem = "Você achou a melhor combinação possível para o grupo.";
    else if (completo) mensagem = `Todos têm mentor, mas dá para somar mais. Consegue achar?`;
    else if (escolhido !== null) mensagem = `Agora escolha quem vai mentorar ${MENTORADOS[escolhido].nome}.`;
    else mensagem = temMouse ? "Arraste cada pessoa até um mentor, ou clique nela." : "Toque em uma pessoa e depois em um mentor.";
  }

  return (
    <figure className="my-10 rounded-2xl border border-black/[0.08] bg-white shadow-soft overflow-hidden md:-mx-6">
      <figcaption className="flex items-baseline justify-between gap-4 px-4 pt-5 md:px-6">
        <span className="font-display text-[22px] leading-tight tracking-[-0.01em] text-black">Faça o pareamento</span>
        <button
          type="button"
          onClick={recomecar}
          className="shrink-0 text-sm text-neutral-500 underline-offset-4 hover:text-momento-brand hover:underline"
        >
          Recomeçar
        </button>
      </figcaption>
      <p aria-live="polite" className={`min-h-12 px-4 pt-1 text-[15px] md:min-h-0 md:px-6 ${aviso ? "text-[#b04427]" : "text-neutral-600"}`}>
        {mensagem}
      </p>

      <div className="px-4 md:px-6">
        <div ref={palco} className="relative select-none" style={{ height: ALTURA }}>
          <span className="absolute left-0 top-3 text-[13px] text-neutral-500">Mentorados</span>
          <span className="absolute top-3 text-[13px] text-neutral-500" style={{ left: largura - larguraFicha }}>
            Mentores
          </span>

          {MENTORADOS.map((pessoa, j) => {
            const m = pares[j];
            return (
              <button
                key={pessoa.nome}
                type="button"
                onClick={() => escolher(j)}
                aria-pressed={escolhido === j}
                aria-label={`${pessoa.nome}, ${pessoa.pedido}. Interesses: ${pessoa.interesses.join(", ")}. Carreira: ${pessoa.carreiras.join(", ")}. ${m === null ? "Sem mentor" : `Com ${MENTORES[m].nome}, nota ${formatarNota(NOTAS[j][m])}`}`}
                className="absolute left-0 flex flex-col justify-start rounded-xl border bg-white px-2.5 pt-3 text-left md:px-3 transition-[border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-momento-brand"
                style={{
                  top: TOPO + j * PASSO_FICHA,
                  width: larguraFicha,
                  height: ALTURA_FICHA,
                  borderColor: escolhido === j ? pessoa.cor : "rgb(0 0 0 / 0.1)",
                  boxShadow: escolhido === j ? `0 0 0 1px ${pessoa.cor}` : "none",
                }}
              >
                <span className="block text-[17px] font-bold leading-tight text-black">{pessoa.nome}</span>
                <span className="mt-2.5 text-[13px] leading-snug text-neutral-800">{pessoa.pedido}</span>
                <span className="mt-1 text-[13px] leading-snug text-neutral-500">{pessoa.interesses.join(", ")}</span>
                <span className="text-[13px] leading-snug text-neutral-500">{pessoa.carreiras.join(", ")}</span>
              </button>
            );
          })}

          {MENTORES.map((mentor, m) => {
            const valor = escolhido === null ? null : NOTAS[escolhido][m];
            return (
              <button
                key={mentor.nome}
                type="button"
                disabled={escolhido === null || tocando}
                onClick={() => escolhido !== null && parear(escolhido, m)}
                aria-label={
                  escolhido === null
                    ? `${descrever(mentor)}. ${mentor.vagas} ${mentor.vagas === 1 ? "vaga" : "vagas"}`
                    : `Parear ${MENTORADOS[escolhido].nome} com ${descrever(mentor)}. Nota ${formatarNota(NOTAS[escolhido][m])}`
                }
                className="absolute flex flex-col justify-start rounded-md bg-momento-deep px-2.5 pt-2.5 text-left md:px-3 text-white transition-colors duration-200 enabled:cursor-pointer enabled:hover:bg-momento-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-momento-brand"
                style={{ top: TOPO + m * PASSO_MENTOR, left: largura - larguraFicha, width: larguraFicha, height: ALTURA_MENTOR }}
              >
                <span className="flex items-baseline justify-between">
                  <Traco className="text-[17px] font-bold leading-tight" combina={escolhido !== null && MENTORADOS[escolhido].mentorPreferido === mentor.nome}>
                    {mentor.nome}
                  </Traco>
                  <span className="text-[17px] tabular-nums">{valor === null ? "" : formatarNota(valor)}</span>
                </span>
                <span className="mt-1.5 block h-1 rounded-full bg-white/15">
                  <motion.span
                    className="block h-full origin-left rounded-full"
                    style={{ backgroundColor: "#E4D6FF" }}
                    initial={false}
                    animate={{ scaleX: valor ?? 0 }}
                    transition={MOLA}
                  />
                </span>
                <Perfil mentor={mentor} mentorado={escolhido === null ? null : MENTORADOS[escolhido]} />
              </button>
            );
          })}

          {MENTORES.flatMap((mentor, m) =>
            Array.from({ length: mentor.vagas }, (_, v) => {
              const { x, y } = vagaEm(m, v, largura - larguraFicha);
              return (
                <span
                  key={`${mentor.nome}-${v}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute rounded-full border border-dashed border-white/50"
                  style={{ width: PECA, height: PECA, left: x - PECA / 2, top: y - PECA / 2 }}
                />
              );
            }),
          )}

          {MENTORADOS.map((pessoa, j) => (
            <Peca
              key={pessoa.nome}
              letra={pessoa.nome[0]}
              cor={pessoa.cor}
              casa={casa(j)}
              destino={destino(j)}
              nota={pares[j] === null ? null : NOTAS[j][pares[j]]}
              atraso={vendoOtimo ? j * 0.12 : 0}
              larguraPalco={largura}
              arrastavel={temMouse && !vendoOtimo && !tocando}
              onEscolher={() => escolher(j)}
              onPegar={() => {
                setMexeu(true);
                setAviso(null);
                setDaSimulacao(false);
                setSelecionado(j);
              }}
              onSoltar={(x, y) => {
                setSelecionado(null);
                soltar(j, x, y);
              }}
            />
          ))}

          {visivel && !mexeu && !semMovimento && (
            <Demonstracao
              letra={MENTORADOS[0].nome[0]}
              cor={MENTORADOS[0].cor}
              de={casa(0)}
              para={vagaEm(1, 0, largura - larguraFicha)}
              arrastando={temMouse}
            />
          )}
        </div>
      </div>

      <div className="border-t border-black/[0.08] px-4 py-5 md:px-6">
        <Placar rotulo={daSimulacao ? "Maior nota" : "Sua soma"} valor={minhaSoma} maximo={somaOtima} cor="#855cc4" />
        <Placar rotulo="Algoritmo" valor={vendoOtimo || acertou ? somaOtima : null} maximo={somaOtima} cor="#241240" />

        <div className="mt-4 flex flex-wrap gap-3">
          {completo && !acertou && !tocando && (
            <Botao
              principal
              onClick={() => {
                setAviso(null);
                setSelecionado(null);
                setVendoOtimo(!vendoOtimo);
              }}
            >
              {vendoOtimo ? "Voltar para a anterior" : "Ver o que o algoritmo faria"}
            </Botao>
          )}
          <Botao key="simulacao" principal={!completo && !tocando} onClick={tocando ? parar : assistir}>
            {tocando ? "Parar" : daSimulacao ? "Assistir de novo" : "Assistir à simulação"}
          </Botao>
        </div>

        {vendoOtimo && <Diferencas meus={meus} />}
      </div>
    </figure>
  );
}

/** Quem é o mentor, com o que conta para a nota do mentorado escolhido aceso. */
function Perfil({ mentor, mentorado }: { mentor: Mentor; mentorado: Mentorado | null }) {
  const atendidas = mentorado ? preferenciasAtendidas(mentor, mentorado) : [];
  const linhas = [
    [
      { texto: tratamento(mentor), combina: atendidas.includes("genero_fem") || atendidas.includes("genero_masc") },
      { texto: mentor.universidade, combina: atendidas.includes("mesma_universidade") },
    ],
    [{ texto: mentor.curso, combina: atendidas.includes("mesmo_curso") }],
    mentor.interesses.map((texto) => ({ texto, combina: !!mentorado?.interesses.includes(texto) })),
    mentor.carreiras.map((texto) => ({ texto, combina: !!mentorado?.carreiras.includes(texto) })),
  ];

  return (
    <span className="mt-2 flex flex-col gap-1 text-[13px] leading-snug">
      {linhas.map((itens, i) => (
        <span key={i} className="flex gap-x-2.5 whitespace-nowrap">
          {itens.map(({ texto, combina }) => (
            <Traco key={texto} className={mentorado && !combina ? "text-white/55" : "text-white/85"} combina={combina}>
              {texto}
            </Traco>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Fundo claro, e não só outra cor, para o destaque não depender de ver cores. */
function Traco({ combina, className, children }: { combina: boolean; className: string; children: React.ReactNode }) {
  return (
    <span className={`-mx-1 rounded px-1 transition-colors duration-200 ${className} ${combina ? "bg-momento-light !text-momento-deep" : ""}`}>
      {children}
    </span>
  );
}

function tratamento(mentor: Mentor): string {
  return mentor.genero === "F" ? "mentora" : "mentor";
}

function descrever(mentor: Mentor): string {
  return `${mentor.nome}, ${tratamento(mentor)}, ${mentor.curso}, ${mentor.universidade}. Interesses: ${mentor.interesses.join(", ")}. Carreira: ${mentor.carreiras.join(", ")}`;
}

function Botao({ principal = false, onClick, children }: { principal?: boolean; onClick: () => void; children: React.ReactNode }) {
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

type PecaProps = {
  letra: string;
  cor: string;
  casa: Ponto;
  destino: Ponto;
  nota: number | null;
  atraso: number;
  larguraPalco: number;
  arrastavel: boolean;
  onEscolher: () => void;
  onPegar: () => void;
  onSoltar: (x: number, y: number) => void;
};

function Peca({ letra, cor, casa, destino, nota, atraso, larguraPalco, arrastavel, onEscolher, onPegar, onSoltar }: PecaProps) {
  const x = useMotionValue(destino.x);
  const y = useMotionValue(destino.y);
  const arrastou = useRef(false);
  const larguraAnterior = useRef(larguraPalco);
  const [solturas, setSolturas] = useState(0);
  const semMovimento = useReducedMotion();

  // `solturas` refaz o caminho quando a peça é largada e o destino não mudou.
  useEffect(() => {
    const redimensionou = larguraAnterior.current !== larguraPalco;
    larguraAnterior.current = larguraPalco;
    if (semMovimento || redimensionou) {
      x.jump(destino.x);
      y.jump(destino.y);
      return;
    }
    const animacoes = [animate(x, destino.x, { ...MOLA, delay: atraso }), animate(y, destino.y, { ...MOLA, delay: atraso })];
    return () => animacoes.forEach((a) => a.stop());
  }, [x, y, destino.x, destino.y, atraso, larguraPalco, semMovimento, solturas]);

  return (
    <>
      <Linha x={x} y={y} casa={casa} cor={cor} nota={nota} />
      <motion.div
        aria-hidden="true"
        className={`absolute left-0 top-0 z-10 flex items-center justify-center rounded-full text-[15px] font-bold text-white ${arrastavel ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
        style={{ x, y, width: PECA, height: PECA, marginLeft: -PECA / 2, marginTop: -PECA / 2, backgroundColor: cor }}
        drag={arrastavel}
        dragMomentum={false}
        whileHover={arrastavel ? { scale: 1.1 } : undefined}
        whileDrag={{ scale: 1.15 }}
        onDragStart={() => {
          arrastou.current = true;
          onPegar();
        }}
        onDragEnd={() => {
          onSoltar(x.get(), y.get());
          setSolturas((n) => n + 1);
        }}
        onPointerDown={() => {
          arrastou.current = false;
        }}
        onClick={() => {
          if (!arrastou.current) onEscolher();
        }}
      >
        {letra}
      </motion.div>
    </>
  );
}

/**
 * A dica de uso: mostra o gesto três vezes e para. Some no primeiro clique.
 *
 * Com mouse, um cursor leva uma cópia da peça até o mentor. No toque não se
 * arrasta, então a ponta de um dedo toca na pessoa e depois no mentor.
 */
function Demonstracao({ letra, cor, de, para, arrastando }: { letra: string; cor: string; de: Ponto; para: Ponto; arrastando: boolean }) {
  const caminho = useMotionValue(0);
  const opacidade = useMotionValue(0);
  const pressao = useMotionValue(1);
  const x = useTransform(caminho, (t) => de.x + (para.x - de.x) * t);
  const y = useTransform(caminho, (t) => de.y + (para.y - de.y) * t);

  useEffect(() => {
    const ciclo = { duration: 3, repeat: 2, repeatDelay: 0.9, delay: 0.8 };
    const animacoes = [
      animate(opacidade, [0, 1, 1, 0], { ...ciclo, times: [0, 0.12, 0.88, 1] }),
      animate(caminho, [0, 0, 1, 1], { ...ciclo, times: [0, 0.25, 0.7, 1], ease: "easeInOut" }),
      animate(pressao, [1, 1, 0.82, arrastando ? 0.82 : 1, arrastando ? 0.82 : 1, 0.82, 1, 1], {
        ...ciclo,
        times: [0, 0.14, 0.2, 0.26, 0.7, 0.76, 0.82, 1],
      }),
    ];
    return () => animacoes.forEach((a) => a.stop());
  }, [caminho, opacidade, pressao, arrastando]);

  return (
    <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" style={{ opacity: opacidade }}>
      {arrastando && <Linha x={x} y={y} casa={de} cor={cor} nota={null} />}
      <motion.div className="absolute left-0 top-0 z-10" style={{ x, y }}>
        {arrastando ? (
          <>
            <span
              className="absolute flex items-center justify-center rounded-full text-[15px] font-bold text-white shadow-soft"
              style={{ width: PECA, height: PECA, left: -PECA / 2, top: -PECA / 2, backgroundColor: cor }}
            >
              {letra}
            </span>
            <motion.svg className="absolute left-0.5 top-0.5 origin-top-left" width="26" height="30" viewBox="0 0 26 30" style={{ scale: pressao }}>
              <path d="M2 2v21l5.6-5.2 3.9 9.2 4.2-1.8-3.9-9h7.7z" fill="#000" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
            </motion.svg>
          </>
        ) : (
          <motion.span
            className="absolute rounded-full border-2 border-white bg-black/35 shadow-soft"
            style={{ width: 44, height: 44, left: -22, top: -22, scale: pressao }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}

/** A ligação entre a ficha e a peça. A espessura é a nota do par. */
function Linha({ x, y, casa, cor, nota }: { x: MotionValue<number>; y: MotionValue<number>; casa: Ponto; cor: string; nota: number | null }) {
  const caminho = useTransform([x, y], ([px, py]: number[]) => {
    const meio = (casa.x + px) / 2;
    return `M ${casa.x} ${casa.y} C ${meio} ${casa.y}, ${meio} ${py}, ${px} ${py}`;
  });
  const espessura = 1.5 + (nota ?? 0) * 9;

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] h-full w-full overflow-visible" fill="none">
      <circle cx={casa.x} cy={casa.y} r={PECA / 2 - 1} stroke={cor} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 4" />
      <motion.path d={caminho} stroke={cor} strokeOpacity={0.35} strokeWidth={espessura} strokeLinecap="round" />
      {nota !== null && <motion.path d={caminho} stroke={cor} strokeWidth={2} strokeLinecap="round" className="fluxo" />}
    </svg>
  );
}

function Placar({ rotulo, valor, maximo, cor }: { rotulo: string; valor: number | null; maximo: number; cor: string }) {
  return (
    <div className="mb-2 grid grid-cols-[84px_1fr_44px] items-center gap-3 text-[15px] text-neutral-600">
      <span>{rotulo}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-momento-lightest">
        <motion.span
          className="block h-full origin-left rounded-full"
          style={{ backgroundColor: cor }}
          initial={false}
          animate={{ scaleX: (valor ?? 0) / maximo }}
          transition={MOLA}
        />
      </span>
      <span className="text-right font-bold tabular-nums text-black">{valor === null ? "?" : formatarNota(valor)}</span>
    </div>
  );
}

/** Quem ganhou e quem cedeu, na troca da combinação do leitor pela ótima. */
function Diferencas({ meus }: { meus: Pares }) {
  const mudancas = MENTORADOS.flatMap((pessoa, j) => {
    const antes = meus[j];
    const depois = OTIMO[j];
    if (antes === null || antes === depois) return [];
    return [{ pessoa, antes: NOTAS[j][antes], depois: NOTAS[j][depois], mentor: MENTORES[depois].nome }];
  });

  return (
    <ul className="mt-5 grid gap-x-8 gap-y-2 text-[15px] text-neutral-600 sm:grid-cols-2">
      {mudancas.map(({ pessoa, antes, depois, mentor }) => (
        <li key={pessoa.nome} className="flex items-baseline justify-between gap-3">
          <span>
            <strong className="text-black">{pessoa.nome}</strong> vai para {mentor}
          </span>
          <span className="whitespace-nowrap tabular-nums">
            {formatarNota(antes)} → <strong className={depois > antes ? "text-momento-mid" : "text-[#b04427]"}>{formatarNota(depois)}</strong>
          </span>
        </li>
      ))}
    </ul>
  );
}

function paresAte(passo: number): Pares {
  const fechados = GULOSO.slice(0, Math.floor((passo + 1) / 2));
  return MENTORADOS.map((_, j) => fechados.find(([mentorado]) => mentorado === j)?.[1] ?? null);
}

function emFoco(passo: number): number | null {
  return passo % 2 === 0 && passo < PASSO_PAUSA ? GULOSO[passo / 2][0] : null;
}

function narrar(passo: number): string {
  if (passo === PASSO_PAUSA) return `Deu ${formatarNota(somar(paresAte(passo)))}. Agora o algoritmo, que olha o grupo inteiro.`;
  const vez = Math.floor(passo / 2);
  const [j, m] = GULOSO[vez];
  const par = `${MENTORADOS[j].nome} com ${MENTORES[m].nome}, ${formatarNota(NOTAS[j][m])}.`;
  return vez === 0 ? `Pegando sempre a maior nota: ${par}` : `A maior que sobrou: ${par}`;
}

function vagaEm(mentor: number, vaga: number, esquerda: number): Ponto {
  return {
    x: esquerda + 12 + PECA / 2 + vaga * (PECA + 8),
    y: TOPO + mentor * PASSO_MENTOR + ALTURA_MENTOR - PECA / 2 - 14,
  };
}

function somar(pares: Pares): number {
  return pares.reduce<number>((soma, m, j) => (m === null ? soma : soma + NOTAS[j][m]), 0);
}

const MOUSE = "(hover: hover) and (pointer: fine)";

function useTemMouse(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia(MOUSE);
      consulta.addEventListener("change", avisar);
      return () => consulta.removeEventListener("change", avisar);
    },
    () => window.matchMedia(MOUSE).matches,
    () => false,
  );
}
