/**
 * A nota de compatibilidade do `algo-mentoria`, em miniatura.
 *
 * É a mesma conta do `src/score.py` de lá, com os pesos do `config.yaml`, e
 * existe para as figuras do post nunca mostrarem número inventado. Fica de fora o
 * que o exemplo não usa: sinônimos, cobertura do FullStack e nome ambíguo. Se um
 * peso mudar lá, muda aqui.
 */

export const PESOS = { mentorPreferido: 0.5, preferencias: 0.3, interesses: 0.1, carreira: 0.1 };

/** Peso por ordem de escolha do mentorado: o primeiro interesse vale mais. */
const ORDEM = [4, 3, 2];

type Pessoa = {
  nome: string;
  interesses: string[];
  carreiras: string[];
  universidade: string;
  curso: string;
};

export type Mentor = Pessoa & { genero: "F" | "M"; vagas: number };

export type Preferencia = "genero_fem" | "genero_masc" | "mesma_universidade" | "mesmo_curso";

export type Mentorado = Pessoa & { preferencias: Preferencia[]; mentorPreferido?: string };

export type Criterio = keyof typeof PESOS;

/** Cada critério isolado, de 0 a 1, antes do peso. */
export function criterios(mentor: Mentor, mentorado: Mentorado): Record<Criterio, number> {
  const pesos = mentorado.interesses.map((area, i) => ({ area, peso: ORDEM[i] ?? 0 }));
  const cobertos = pesos.filter(({ area }) => mentor.interesses.includes(area));
  const carreiras = mentorado.carreiras.filter((c) => mentor.carreiras.includes(c));

  return {
    mentorPreferido: mentorado.mentorPreferido === mentor.nome ? 1 : 0,
    preferencias: fracao(preferenciasAtendidas(mentor, mentorado).length, mentorado.preferencias.length),
    interesses: fracao(somaPesos(cobertos), somaPesos(pesos)),
    carreira: fracao(carreiras.length, mentorado.carreiras.length),
  };
}

export function nota(mentor: Mentor, mentorado: Mentorado): number {
  const valores = criterios(mentor, mentorado);
  return (Object.keys(PESOS) as Criterio[]).reduce((soma, c) => soma + PESOS[c] * valores[c], 0);
}

/** Das preferências que o mentorado marcou, as que este mentor satisfaz. */
export function preferenciasAtendidas(mentor: Mentor, mentorado: Mentorado): Preferencia[] {
  const atende: Record<Preferencia, boolean> = {
    genero_fem: mentor.genero === "F",
    genero_masc: mentor.genero === "M",
    mesma_universidade: mentor.universidade === mentorado.universidade,
    mesmo_curso: mentor.curso === mentorado.curso,
  };
  return mentorado.preferencias.filter((p) => atende[p]);
}

/**
 * Todas as combinações que dão um mentor a cada mentorado sem passar das vagas.
 * Cada uma é o índice do mentor de cada mentorado.
 */
export function combinacoesValidas(mentorados: number, vagas: number[]): number[][] {
  if (mentorados === 0) return [[]];
  return vagas.flatMap((livre, m) =>
    livre === 0
      ? []
      : combinacoesValidas(
          mentorados - 1,
          vagas.map((v, i) => (i === m ? v - 1 : v)),
        ).map((resto) => [m, ...resto]),
  );
}

export function somaDasNotas(notas: number[][], combinacao: number[]): number {
  return combinacao.reduce((soma, m, j) => soma + notas[j][m], 0);
}

/**
 * A melhor combinação para o grupo. Testa todas: serve para um exemplo de quatro
 * pessoas; o algoritmo de verdade usa programação linear inteira porque isto
 * explode com o tamanho.
 */
export function melhorCombinacao(notas: number[][], vagas: number[]): number[] {
  return combinacoesValidas(notas.length, vagas).reduce((melhor, combinacao) =>
    somaDasNotas(notas, combinacao) > somaDasNotas(notas, melhor) ? combinacao : melhor,
  );
}

/**
 * O jeito intuitivo: fecha sempre o par livre de maior nota, até acabar.
 * Devolve os pares `[mentorado, mentor]` na ordem em que foram fechados.
 */
export function maiorNotaPrimeiro(notas: number[][], vagas: number[]): [number, number][] {
  const livres = [...vagas];
  const pareados = new Set<number>();
  const ordem: [number, number][] = [];

  const candidatos = notas
    .flatMap((linha, j) => linha.map((valor, m) => ({ valor, j, m })))
    .sort((a, b) => b.valor - a.valor);

  for (const { j, m } of candidatos) {
    if (pareados.has(j) || livres[m] === 0) continue;
    pareados.add(j);
    livres[m] -= 1;
    ordem.push([j, m]);
  }

  return ordem;
}

function fracao(parte: number, total: number): number {
  return total === 0 ? 0 : parte / total;
}

function somaPesos(itens: { peso: number }[]): number {
  return itens.reduce((soma, { peso }) => soma + peso, 0);
}
