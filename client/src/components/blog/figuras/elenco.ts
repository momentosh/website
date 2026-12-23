import { maiorNotaPrimeiro, melhorCombinacao, nota, type Mentor, type Mentorado } from "@/lib/nota";

/**
 * As pessoas fictícias das figuras.
 *
 * Os perfis foram escolhidos para que dar a cada um o melhor mentor disponível
 * perca para a combinação do grupo: a Ana pede o Davi, mas ele é a única opção
 * boa do Caio. Mudar um perfil muda as notas; confira se isso continua valendo.
 */
export const MENTORES: Mentor[] = [
  {
    nome: "Rita",
    genero: "F",
    vagas: 2,
    interesses: ["Dados", "IA"],
    carreiras: ["startup", "pesquisa"],
    universidade: "UFBA",
    curso: "Computação",
  },
  {
    nome: "Davi",
    genero: "M",
    vagas: 1,
    interesses: ["Dados", "Backend"],
    carreiras: ["startup"],
    universidade: "UFPE",
    curso: "Engenharia",
  },
  {
    nome: "Nina",
    genero: "F",
    vagas: 1,
    interesses: ["Backend", "Frontend"],
    carreiras: ["startup", "big tech"],
    universidade: "USP",
    curso: "Computação",
  },
];

export const MENTORADOS: (Mentorado & { cor: string; pedido: string })[] = [
  {
    nome: "Ana",
    cor: "#693dae",
    pedido: "pediu o Davi ou uma mentora",
    interesses: ["IA", "Dados"],
    carreiras: ["startup", "pesquisa"],
    universidade: "USP",
    curso: "Engenharia",
    preferencias: ["genero_fem"],
    mentorPreferido: "Davi",
  },
  {
    nome: "Bia",
    cor: "#c2553a",
    pedido: "quer uma mentora",
    interesses: ["Backend", "IA"],
    carreiras: ["startup"],
    universidade: "USP",
    curso: "Computação",
    preferencias: ["genero_fem"],
  },
  {
    nome: "Caio",
    cor: "#1f7a78",
    pedido: "quer alguém de Engenharia",
    interesses: ["Frontend", "Backend"],
    carreiras: ["pesquisa", "big tech"],
    universidade: "UFBA",
    curso: "Engenharia",
    preferencias: ["mesmo_curso"],
  },
  {
    nome: "Duda",
    cor: "#a8720f",
    pedido: "quer USP e Engenharia",
    interesses: ["Frontend", "IA"],
    carreiras: ["big tech"],
    universidade: "USP",
    curso: "Engenharia",
    preferencias: ["mesma_universidade", "mesmo_curso"],
  },
];

/** `NOTAS[mentorado][mentor]` */
export const NOTAS = MENTORADOS.map((mentorado) => MENTORES.map((mentor) => nota(mentor, mentorado)));

export const VAGAS = MENTORES.map((m) => m.vagas);

export const OTIMO = melhorCombinacao(NOTAS, VAGAS);

/** Os pares na ordem de quem pega sempre a maior nota: o contraexemplo do ótimo. */
export const GULOSO = maiorNotaPrimeiro(NOTAS, VAGAS);

export function formatarNota(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}
