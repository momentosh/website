import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Os posts do blog, lidos de content/blog/*.md em tempo de build.
 *
 * Sem CMS e sem dependência nova: o blog nasce com a mesma escolha dos
 * documentos legais — markdown em `content/`, editável sem React. O que ele
 * acrescenta é o frontmatter (título, resumo, data, autor), que o
 * `react-markdown` não lê, então o parser mínimo está aqui embaixo. Ele aceita
 * só `chave: valor`, que é tudo o que os posts usam; nada de listas ou aninhamento.
 *
 * Este módulo usa `node:fs` e só pode ser importado por componente de servidor
 * (as páginas de `app/blog`). Os componentes de UI recebem os dados por prop e
 * importam apenas os tipos — `import type` some no build e não puxa o `fs` para
 * o cliente.
 *
 * Arquivos começando com `_` são ignorados: é assim que o `_LEIA-ME.md` que
 * explica o formato fica na mesma pasta sem virar post.
 */

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogPostMeta = {
  /** Vem do nome do arquivo, sem o `.md`. É a URL: /blog/<slug>. */
  slug: string;
  title: string;
  description: string;
  /** Data de publicação, ISO `YYYY-MM-DD`. Ordena a listagem. */
  date: string;
  author: string;
  /** Estimativa para exibir no card e no topo do post. */
  readingMinutes: number;
  /** A versão em inglês, de `<slug>.en.md`. Sem ela, o post fica em português. */
  en: BlogPostTranslation | null;
};

export type BlogPostTranslation = Pick<BlogPostMeta, "title" | "description" | "readingMinutes">;

export type BlogPost = Omit<BlogPostMeta, "en"> & {
  /** O corpo em markdown, sem o frontmatter. */
  content: string;
  en: (BlogPostTranslation & { content: string }) | null;
};

/** Campos que o frontmatter precisa ter. `author` é opcional no arquivo. */
const REQUIRED = ["title", "description", "date"] as const;

/** A tradução herda data e autor do original. */
const REQUIRED_TRANSLATION = ["title", "description"] as const;

const TRANSLATION_SUFFIX = ".en.md";

export async function getAllPosts(): Promise<BlogPostMeta[]> {
  const files = await postFiles();

  const posts = await Promise.all(
    files.map(async (file) => toMeta(await readPost(file))),
  );

  // Mais recente primeiro; o título decide o empate para a ordem não depender
  // da ordem em que o sistema de arquivos devolve os nomes.
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  // O slug vem da URL, então não vira caminho direto: procurar na listagem
  // impede que `../../` alcance arquivo fora de content/blog.
  const match = (await postFiles()).find((post) => post.slug === slug);
  if (!match) return null;

  return readPost(match);
}

type PostFile = { slug: string; file: string; translation: string | null };

async function postFiles(): Promise<PostFile[]> {
  let entries: string[];
  try {
    entries = await readdir(BLOG_DIR);
  } catch {
    // Pasta ausente é blog vazio, não erro de build.
    return [];
  }

  const files = entries.filter((name) => name.endsWith(".md") && !name.startsWith("_"));

  // Tradução sem original quase sempre é nome digitado errado: avisar no build.
  for (const name of files.filter((name) => name.endsWith(TRANSLATION_SUFFIX))) {
    const original = `${name.slice(0, -TRANSLATION_SUFFIX.length)}.md`;
    if (!files.includes(original)) {
      throw new Error(`content/blog/${name}: tradução sem o post original (${original}).`);
    }
  }

  return files
    .filter((name) => !name.endsWith(TRANSLATION_SUFFIX))
    .map((name) => {
      const slug = name.slice(0, -".md".length);
      const translation = `${slug}${TRANSLATION_SUFFIX}`;
      return { slug, file: name, translation: files.includes(translation) ? translation : null };
    });
}

async function readMarkdown(file: string, required: readonly string[]) {
  const raw = await readFile(path.join(BLOG_DIR, file), "utf8");
  const { data, body } = parseFrontmatter(raw, file);

  for (const field of required) {
    if (!data[field]) {
      throw new Error(`content/blog/${file}: frontmatter sem \`${field}\`.`);
    }
  }

  return { data, body };
}

async function readTranslation(file: string): Promise<BlogPost["en"]> {
  const { data, body } = await readMarkdown(file, REQUIRED_TRANSLATION);
  return { title: data.title, description: data.description, readingMinutes: readingMinutes(body), content: body };
}

async function readPost({ slug, file, translation }: PostFile): Promise<BlogPost> {
  const { data, body } = await readMarkdown(file, REQUIRED);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || Number.isNaN(Date.parse(data.date))) {
    throw new Error(`content/blog/${file}: \`date\` deve ser YYYY-MM-DD (recebido: ${data.date}).`);
  }

  return {
    slug,
    title: data.title,
    description: data.description,
    date: data.date,
    author: data.author || "Momento",
    readingMinutes: readingMinutes(body),
    content: body,
    en: translation ? await readTranslation(translation) : null,
  };
}

export function toMeta(post: BlogPost): BlogPostMeta {
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    date: post.date,
    author: post.author,
    readingMinutes: post.readingMinutes,
    en: post.en && {
      title: post.en.title,
      description: post.en.description,
      readingMinutes: post.en.readingMinutes,
    },
  };
}

/** `---` na primeira linha, `---` sozinho fechando; o resto é corpo. */
function parseFrontmatter(raw: string, file: string): { data: Record<string, string>; body: string } {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  if (lines[0].trim() !== "---") {
    // Post sem frontmatter não tem título nem data — falhar cedo, no build.
    throw new Error(`content/blog/${file}: comece o arquivo com um bloco \`---\` de frontmatter.`);
  }

  const closing = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (closing === -1) {
    throw new Error(`content/blog/${file}: frontmatter aberto e não fechado com \`---\`.`);
  }

  const data: Record<string, string> = {};
  for (const line of lines.slice(1, closing)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;

    const match = /^([a-zA-Z][\w-]*):\s*(.*)$/.exec(line);
    if (!match) {
      throw new Error(
        `content/blog/${file}: linha de frontmatter não entendida (${line.trim()}). Use \`chave: valor\`.`,
      );
    }

    data[match[1]] = match[2].trim().replace(/^["'](.*)["']$/, "$1");
  }

  return { data, body: lines.slice(closing + 1).join("\n").trim() };
}

/** ~200 palavras por minuto, o arredondamento comum; 1 é o piso. */
function readingMinutes(body: string): number {
  const words = body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
