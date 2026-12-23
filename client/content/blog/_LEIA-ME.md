# Como publicar no blog

Cada post é um arquivo `.md` nesta pasta. O nome do arquivo vira a URL:
`como-escolher-um-mentor.md` → `/blog/como-escolher-um-mentor`. Use só minúsculas, números e
hífen.

Arquivos que começam com `_` são ignorados (este aqui, por exemplo).

## Formato

```markdown
---
title: Título que aparece no card e no topo do post
description: Um parágrafo curto, usado no card, na listagem e no resultado do Google.
date: 2026-11-03
author: Equipe Momento
---

O texto começa aqui. Use `##` para seções — o `#` é o título do frontmatter.
```

- `title`, `description` e `date` são obrigatórios; o build falha sem eles, de propósito.
- `date` no formato `YYYY-MM-DD`. A listagem ordena do mais recente para o mais antigo.
- `author` é opcional; sem ele aparece "Momento".

## O que o texto aceita

Markdown comum: parágrafos, listas, **negrito**, `código`, citações (`>`), links e imagens.
A tipografia vem do componente `Texto` (`src/components/Texto.tsx`), então não escreva
HTML nem classes no markdown.

Imagens ficam em `public/assets/` e entram como `/assets/nome.png`.

Fórmulas usam LaTeX (KaTeX): `$x_{ij}$` no meio da frase, `$$` em linhas próprias para um bloco.
Por isso, um cifrão comum precisa de barra: `R\$ 10`.

Figuras interativas são componentes de `src/components/blog/figuras`, registrados em
`CorpoDoPost.tsx`. No texto, entram como bloco de código com a linguagem `figura` e o nome:

````markdown
```figura
parear
```
````

As do post do algoritmo calculam as notas em `src/lib/nota.ts`, que repete os pesos do
`algo-mentoria`. Se um peso mudar lá, mude aqui.

## Idioma

O corpo dos posts é em português, como os documentos legais. A moldura (data, autor,
"voltar", navegação) é traduzida automaticamente pelo seletor de idioma do site.
