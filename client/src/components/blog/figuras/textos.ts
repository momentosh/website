/**
 * Os textos das figuras do post, nos dois idiomas.
 *
 * Moram aqui, e não no dicionário do site, porque só o corpo de um post os usa.
 * O idioma chega por prop, do arquivo markdown em que a figura está, então a
 * figura sempre fala a língua do texto em volta.
 */
export type Idioma = "pt" | "en";

const pt = {
  recomecar: "Recomeçar",
  parar: "Parar",
  assistir: "Assistir à simulação",
  assistirDeNovo: "Assistir de novo",
  mentora: "mentora",
  mentor: "mentor",
  /** Interesses, cursos e carreiras do elenco. Em português, o próprio valor. */
  termos: {} as Record<string, string>,
  vagas: (n: number): string => (n === 1 ? "vaga" : "vagas"),
  perfil: (interesses: string, carreira: string) => `Interesses: ${interesses}. Carreira: ${carreira}`,

  parear: {
    titulo: "Faça o pareamento",
    mentorados: "Mentorados",
    mentores: "Mentores",
    /** Na ordem de `MENTORADOS`. */
    pedidos: ["pediu o Davi ou uma mentora", "quer uma mentora", "quer alguém de Engenharia", "quer USP e Engenharia"],
    comoMouse: "Arraste cada pessoa até um mentor, ou clique nela.",
    comoToque: "Toque em uma pessoa e depois em um mentor.",
    escolhaMentor: (nome: string) => `Agora escolha quem vai mentorar ${nome}.`,
    semVaga: (nome: string) => `${nome} está sem vaga. Toque em quem está lá para liberar.`,
    completo: "Todos têm mentor, mas dá para somar mais. Consegue achar?",
    acertou: "Você achou a melhor combinação possível para o grupo.",
    otimo: (soma: string) => `A melhor combinação para o grupo soma ${soma}.`,
    primeiroPar: (a: string, b: string, nota: string) => `Pegando sempre a maior nota: ${a} com ${b}, ${nota}.`,
    proximoPar: (a: string, b: string, nota: string) => `A maior que sobrou: ${a} com ${b}, ${nota}.`,
    pausa: (soma: string) => `Deu ${soma}. Agora o algoritmo, que olha o grupo inteiro.`,
    suaSoma: "Sua soma",
    maiorNota: "Maior nota",
    algoritmo: "Algoritmo",
    verAlgoritmo: "Ver o que o algoritmo faria",
    voltar: "Voltar para a anterior",
    vaiPara: "vai para",
    semMentor: "Sem mentor",
    comMentor: (nome: string, nota: string) => `Com ${nome}, nota ${nota}`,
    acaoParear: (a: string, b: string, nota: string) => `Parear ${a} com ${b}. Nota ${nota}`,
  },

  nota: {
    titulo: "Preencha a inscrição",
    vazia: "Você estuda Engenharia na USP. O que procura em um mentor?",
    aposAssistir: "Agora mude o que quiser e veja o que acontece.",
    empate: (nota: string) => `Empate na frente, com ${nota}.`,
    lider: (nome: string, nota: string) => `Sua maior nota é com ${nome}: ${nota}.`,
    naOrdem: "na ordem",
    criterios: {
      mentorPreferido: "Mentor preferido",
      preferencias: "Preferências",
      interesses: "Interesses",
      carreira: "Carreira",
    },
    preferencias: {
      genero_fem: "uma mentora",
      genero_masc: "um mentor",
      mesma_universidade: "da minha universidade",
      mesmo_curso: "do meu curso",
    },
    /** Uma por passo do `ROTEIRO`. Conferir ao mudar o elenco: dizem quem sobe. */
    roteiro: [
      "Backend é o primeiro interesse. Davi e Nina atendem.",
      "Dados vem em segundo e pesa menos. Só Davi cobre os dois.",
      "Startup todos têm, então ninguém se distancia.",
      "Mesma universidade vale até 30%. Nina passa à frente.",
      "Pedir a Rita pelo nome vale 50%. Ela sai do último lugar para o primeiro.",
    ],
  },

  solver: {
    titulo: "Procure a melhor soma",
    assistir: "Assistir à busca",
    inicio: (possiveis: number, validas: number) => `Há ${possiveis} combinações possíveis, e só ${validas} respeitam as vagas.`,
    testando: (n: number, total: number, soma: string) => `Testando ${n} de ${total}. A melhor até agora soma ${soma}.`,
    passouDasVagas: (nome: string) => `${nome} passou das vagas, então esta combinação não vale.`,
    fim: (total: number, soma: string) => `Das ${total} combinações que valem, a melhor soma ${soma}.`,
    vale: (soma: string, n: number, total: number) => `Vale, e soma ${soma}. Você testou ${n} de ${total}.`,
    usadas: (n: number, vagas: number) => `${n} de ${vagas} ${vagas === 1 ? "vaga" : "vagas"}`,
    soma: "Soma",
    combinacoes: (total: number) => `As ${total} combinações que valem`,
    dica: "Toque em uma barra para ver",
    celula: (a: string, b: string, nota: string) => `${a} com ${b}, nota ${nota}`,
    barraTestada: (n: number, soma: string) => `Combinação ${n}, soma ${soma}`,
    barraNova: (n: number) => `Testar a combinação ${n}`,
  },
};

export type Textos = typeof pt;

const en: Textos = {
  recomecar: "Start over",
  parar: "Stop",
  assistir: "Watch the simulation",
  assistirDeNovo: "Watch again",
  mentora: "woman",
  mentor: "man",
  termos: {
    Dados: "Data",
    IA: "AI",
    Computação: "Computing",
    Engenharia: "Engineering",
    pesquisa: "research",
  },
  vagas: (n) => (n === 1 ? "spot" : "spots"),
  perfil: (interesses, carreira) => `Interests: ${interesses}. Career: ${carreira}`,

  parear: {
    titulo: "Make the matches",
    mentorados: "Mentees",
    mentores: "Mentors",
    pedidos: ["asked for Davi, or a woman", "wants a woman", "wants someone in Engineering", "wants USP and Engineering"],
    comoMouse: "Drag each person to a mentor, or click them.",
    comoToque: "Tap a person, then tap a mentor.",
    escolhaMentor: (nome) => `Now choose who will mentor ${nome}.`,
    semVaga: (nome) => `${nome} has no spots left. Tap whoever is there to free one.`,
    completo: "Everyone has a mentor, but the total can go higher. Can you find it?",
    acertou: "You found the best possible combination for the group.",
    otimo: (soma) => `The best combination for the group adds up to ${soma}.`,
    primeiroPar: (a, b, nota) => `Always taking the highest score: ${a} with ${b}, ${nota}.`,
    proximoPar: (a, b, nota) => `The highest one left: ${a} with ${b}, ${nota}.`,
    pausa: (soma) => `That gives ${soma}. Now the algorithm, which looks at the whole group.`,
    suaSoma: "Your total",
    maiorNota: "Top score",
    algoritmo: "Algorithm",
    verAlgoritmo: "See what the algorithm would do",
    voltar: "Back to the previous one",
    vaiPara: "goes to",
    semMentor: "No mentor",
    comMentor: (nome, nota) => `With ${nome}, score ${nota}`,
    acaoParear: (a, b, nota) => `Match ${a} with ${b}. Score ${nota}`,
  },

  nota: {
    titulo: "Fill in the application",
    vazia: "You study Engineering at USP. What do you want in a mentor?",
    aposAssistir: "Now change anything you like and see what happens.",
    empate: (nota) => `Tied for first, with ${nota}.`,
    lider: (nome, nota) => `Your highest score is with ${nome}: ${nota}.`,
    naOrdem: "in order",
    criterios: {
      mentorPreferido: "Preferred mentor",
      preferencias: "Preferences",
      interesses: "Interests",
      carreira: "Career",
    },
    preferencias: {
      genero_fem: "a woman",
      genero_masc: "a man",
      mesma_universidade: "from my university",
      mesmo_curso: "from my major",
    },
    roteiro: [
      "Backend is the first interest. Davi and Nina both cover it.",
      "Data comes second and weighs less. Only Davi covers both.",
      "They all have startup experience, so nobody pulls ahead.",
      "Same university is worth up to 30%. Nina takes the lead.",
      "Asking for Rita by name is worth 50%. She goes from last to first.",
    ],
  },

  solver: {
    titulo: "Find the highest total",
    assistir: "Watch the search",
    inicio: (possiveis, validas) => `There are ${possiveis} possible combinations, and only ${validas} fit the available spots.`,
    testando: (n, total, soma) => `Testing ${n} of ${total}. The best so far adds up to ${soma}.`,
    passouDasVagas: (nome) => `${nome} is over capacity, so this combination is not valid.`,
    fim: (total, soma) => `Of the ${total} valid combinations, the best adds up to ${soma}.`,
    vale: (soma, n, total) => `Valid, and it adds up to ${soma}. You have tested ${n} of ${total}.`,
    usadas: (n, vagas) => `${n} of ${vagas} ${vagas === 1 ? "spot" : "spots"}`,
    soma: "Total",
    combinacoes: (total) => `The ${total} valid combinations`,
    dica: "Tap a bar to see it",
    celula: (a, b, nota) => `${a} with ${b}, score ${nota}`,
    barraTestada: (n, soma) => `Combination ${n}, total ${soma}`,
    barraNova: (n) => `Test combination ${n}`,
  },
};

export const TEXTOS: Record<Idioma, Textos> = { pt, en };

export function termo(texto: string, idioma: Idioma): string {
  return TEXTOS[idioma].termos[texto] ?? texto;
}

/** Vários termos do elenco, separados por vírgula. */
export function lista(textos: string[], idioma: Idioma): string {
  return textos.map((texto) => termo(texto, idioma)).join(", ");
}

export function formatarNota(valor: number, idioma: Idioma): string {
  const texto = valor.toFixed(2);
  return idioma === "pt" ? texto.replace(".", ",") : texto;
}
