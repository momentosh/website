---
title: Como o Momento decide quem mentora quem
description: Por dentro do algoritmo que transforma interesses, preferências e escolhas do formulário em pareamentos — a nota de cada par, o modelo de otimização e o que ele não faz.
date: 2026-12-23
author: Equipe Momento
---

Todo ciclo começa com a mesma pergunta: quem conversa com quem? Dezenas de mentores, cada
um com uma área, uma trajetória e um limite de mentorados, e centenas de pessoas querendo
entrar. Feito à mão, esse pareamento vira uma planilha enorme e uma decisão que ninguém
consegue explicar depois — por que a Ana ficou com o João e não com a Maria?

Para resolver isso, construímos um modelo de otimização — e as decisões de produto ficam
embutidas nele.

## O problema não é escolher um par. É escolher todos.

Imagine 30 mentores e 50 mentorados, com cada mentor atendendo de uma a três pessoas. O
número de pareamentos possíveis é gigantesco, mas o problema não é o tamanho: as escolhas
competem entre si.

Se você pegar o mentorado com a melhor combinação e der a ele o mentor dos sonhos, pode
ter tirado esse mentor de alguém que só tinha aquela opção boa. A escolha individualmente
perfeita pode ser a pior para o grupo. É esse tipo de decisão que a intuição não resolve —
e a matemática resolve bem.

Tente você. São quatro mentorados, três mentores e quatro vagas. Ao escolher alguém, aparece a
nota da pessoa com cada mentor, e o que os dois têm em comum fica destacado. Mais adiante
mostramos como essa nota é calculada. Se preferir só olhar, aperte "Assistir à simulação".

```figura
parear
```

A Ana pediu o Davi pelo nome, e essa é a maior nota da tela. Só que o Davi também é a única
opção boa para o Caio. Quando ela fica com a Rita, perde pouco, e o grupo ganha muito.

## Do formulário ao número

O ponto de partida é o formulário de inscrição, lido direto de planilhas do Google ou de
CSV. Antes de qualquer cálculo, os dados passam por três etapas:

- **Mapeamento de colunas**: o formulário muda de ciclo para ciclo, então o sistema traduz
  os nomes das colunas para os que o modelo espera, sem tocar no código.
- **Combinação de colunas**: quando a mesma informação está espalhada em duas perguntas
  (duas colunas de carreira, por exemplo), elas são juntadas antes do mapeamento.
- **Validação**: colunas obrigatórias, IDs duplicados, interesses e carreiras fora do
  previsto. O que passa disso é avisado, não escondido.

O que sai daí, para cada pessoa: interesses, caminhos de carreira que quer explorar,
preferências sobre quem a mentora, o nome de um mentor específico se houver — e, no caso
dos mentores, quantas pessoas aceita atender.

## A nota de compatibilidade

Para cada par possível, o modelo calcula uma nota de até 1: a soma ponderada de quatro
sinais — **mentor preferido (50%)**, **preferências (30%)**, **interesses (10%)** e
**carreira (10%)**.

Agora a inscrição é sua. Marque o que você quer e veja a nota de cada mentor se formar. O
espaço de cada critério na barra é o peso dele.

```figura
nota
```

O que cada um mede:

### Mentor preferido

Vale 1 se o mentorado citou o mentor, 0 se não citou. O campo é de texto livre, e há quem
escreva só o primeiro nome, cite vários mentores ou mande um parágrafo inteiro. Por isso o
modelo procura no texto as partes do nome de cada mentor, ignorando maiúsculas e acentos.
Uma parte que só aquele mentor tem já basta. Se houver duas Letícias, "Letícia" sozinho não
conta para nenhuma delas: é preciso mais uma parte do nome, como o sobrenome.

Com metade do peso total, a escolha direta é o sinal mais forte. Ela não é absoluta: se
aquele mentor não tem vaga, ou se outro mentorado depende dele para não ficar sem ninguém,
a otimização pode alocar diferente. O peso grande diz que a preferência quase sempre
ganha — não que ganha sempre.

### Preferências

O mentorado marca quais aspectos importam — gênero, mesma universidade, mesmo curso. A
nota é a fração dessas preferências que o mentor satisfaz. Quem marca uma e é atendido
tira 1; quem marca duas e é atendido em uma tira 0,5. Quem não marca nada recebe 0 nesse
critério, e ele simplesmente não pesa na decisão.

### Interesses

O que pesa é a ordem em que o mentorado escolheu as áreas: a primeira vale 4, a segunda 3 e
a terceira 2. A nota é a fração dessa prioridade que o mentor cobre. Quem marcou três áreas e
encontra um mentor só com a primeira fica com 4 de 9, cerca de 0,44.

Antes da conta, o modelo trata como iguais nomes diferentes para a mesma coisa ("Deep
Learning" conta como Inteligência Artificial, por exemplo). Um mentor de FullStack também
atende quem pediu Backend ou Frontend.

### Carreira

O mentorado pode marcar mais de um caminho — startup, big tech, empreendedorismo,
pesquisa. A nota é a fatia desses caminhos em que o mentor tem experiência. Se o mentorado
quer startup e pesquisa e o mentor só tem startup, a nota é 0,5. Um mentor com trajetória
variada tende a se sair melhor, porque cobre mais do que a pessoa quer explorar.

### Um exemplo

Uma mentorada de Ciência da Computação da UFPE marcou **Backend** como primeiro interesse e
**Ciência de Dados** como segundo, quer explorar **startup** e pediu alguém **da mesma universidade**.
Dois mentores disputam a vaga dela:

- **Mentor A** — interesses em Backend e Pesquisa Operacional, experiência em startup, da
  mesma universidade. Interesse 0,57, carreira 1,00, preferência 1,00. **Nota final: 0,46.**
- **Mentor B** — interesse em Ciência de Dados, experiência em big tech, de outra
  universidade. Interesse 0,43, carreira 0,00, preferência 0,00. **Nota final: 0,04.**

Se a mentorada tivesse escrito o nome do Mentor B no formulário, ele somaria mais 0,5 e
passaria à frente (0,54). É assim que a preferência direta funciona na prática.

### Não repetir mentor

Quem já participou de um ciclo não deveria, em princípio, cair com a mesma pessoa de novo.
Quando um par repete uma rotação anterior, o modelo desconta 0,5 da nota dele. É um desconto,
não uma proibição: se não houver outra saída, a repetição acontece e fica registrada para o
time revisar.

O valor é proposital. É o máximo que um mentor não pedido consegue somar, então uma
repetição casual perde para qualquer alternativa razoável. Já quem pede o mesmo mentor pelo
nome cancela o desconto, e o par volta a disputar pelos outros critérios. Com o desconto, a
nota de um par pode ficar abaixo de zero.

## O grupo inteiro, não cada par

Com todas as notas calculadas, o problema vira uma **programação linear inteira**. Cada
par possível tem uma variável de decisão: 1 se for pareado, 0 se não. O objetivo é
maximizar a soma das notas de todos os pareamentos:

$$
\begin{aligned}
\max \quad & \sum_{i \in I} \sum_{j \in J} b_{ij}\, x_{ij} \\[1.2em]
\text{sujeito a} \quad & \sum_{i \in I} x_{ij} = 1 && \forall\, j \in J \\[0.6em]
& \sum_{j \in J} x_{ij} \le q_i && \forall\, i \in I \\[0.6em]
& x_{ij} \in \{0, 1\}
\end{aligned}
$$

Aqui $I$ são os mentores e $J$ os mentorados. $b_{ij}$ é a nota do par, $q_i$ é quantas pessoas
o mentor $i$ aceita atender, e $x_{ij}$ é a decisão: 1 se os dois forem pareados, 0 se não.

É a turma do começo do post, agora do jeito que o solver a vê: uma grade de notas. Escolha um
mentor em cada linha e procure a maior soma sem passar das vagas.

```figura
solver
```

Com quatro pessoas dá para testar tudo. Com dezenas, o número de combinações explode, e é aí
que entra a otimização.

As duas primeiras restrições são o coração do modelo. A primeira diz que **cada mentorado
tem exatamente um mentor** — não é um bônus a alcançar, é uma regra. Se não houver vaga
para todo mundo, o modelo não devolve uma lista com gente de fora: fica inviável, e o time
precisa agir (aumentar capacidade, abrir mais vagas) antes de rodar de novo. A segunda
impede que um mentor receba mais gente do que se dispôs a atender.

Há ainda uma restrição opcional: todos os mentores precisam ter pelo menos um mentorado.
Ela garante que ninguém fique de fora do programa, e é desligada automaticamente quando há
menos mentorados do que mentores — caso em que a exigência seria impossível.

> O que o solver entrega não é o melhor mentor para cada pessoa. É a melhor combinação de
> todos os pares ao mesmo tempo. Às vezes alguém não fica com a primeira opção para que
> duas ou três outras pessoas fiquem com uma opção muito melhor.

## Quem resolve

O modelo é resolvido pelo **HiGHS**, um solver open source de otimização. Num cenário de
teste, 50 mentores e 75 mentorados geram 3.750 variáveis binárias — e a solução ótima saiu
em cerca de 0,05 segundo. Não é força bruta: o solver prova que não existe combinação
melhor para o modelo dado.

A frase tem uma parte importante escondida: **para o modelo dado**. O ótimo é ótimo em
relação às notas e restrições que definimos. A matemática não decide se mentor preferido
vale mais que interesses; essa é uma decisão de produto, tomada por gente e revisada a cada
ciclo.

## O que o algoritmo não faz

Vale ser explícito sobre os limites:

- **Não mede química.** O que entra é o que a pessoa escreveu no formulário. Duas pessoas
  com nota alta podem não se dar bem; duas com nota média podem construir uma relação
  excelente.
- **Não entende texto livre.** A única resposta aberta que entra no cálculo é o nome do
  mentor preferido, e dela o modelo só procura nomes. O resto fica para quem lê a inscrição.
- **Não padroniza tudo.** Nomes de universidade e de curso ainda dependem de escrita
  consistente entre as pessoas. É um ponto conhecido de melhoria.
- **Pode ter mais de uma solução ótima.** Quando duas combinações empatam, o solver escolhe
  uma. Diferenças pequenas de nota entre pareamentos não devem ser lidas como veredito.
- **Não aprende com as sessões.** O que acontece nas conversas ainda não volta para o
  modelo. Esse é o próximo passo natural.

## Um resultado que dá para auditar

A saída é uma tabela com cada pareamento, a nota daquele par e quantas vagas cada mentor
usou. Em cima dela, o time acompanha benefício médio, mínimo e máximo, e quantos mentores
foram utilizados. Duas garantias vêm das próprias restrições do modelo: quando há solução,
todo mentorado sai com um mentor e nenhum mentor passa do próprio limite.

Mais importante que os números é o que eles permitem: discutir uma alocação com dados na
mão, ajustar um peso e rodar de novo, e explicar para qualquer pessoa por que aquele par
aconteceu. Foi essa troca — de "achismo" documentado em planilha para uma decisão
reprodutível — que motivou o projeto.

## Aberto, de propósito

O código do algoritmo é open source e vive em
[github.com/momentosh/algo-mentoria](https://github.com/momentosh/algo-mentoria). Os pesos,
as capacidades e o mapeamento das colunas ficam num arquivo de configuração, e o código tem
testes automatizados.

Se você quer entender o cálculo por dentro, sugerir um critério novo ou apontar onde a
modelagem erra, o repositório está aberto para isso. A pergunta "quem mentora quem" é
humana demais para ficar escondida numa caixa-preta.
