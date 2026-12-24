"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { formatDate } from "@/lib/format";
import type { BlogPostMeta } from "@/lib/blog";

type BlogPostProps = { post: BlogPostMeta; corpo: React.ReactNode; corpoEn: React.ReactNode };

/**
 * Um post, no idioma escolhido no seletor da navbar.
 *
 * Os dois corpos chegam prontos do servidor (`CorpoDoPost`), para o markdown e o
 * KaTeX não irem para o navegador; aqui só se escolhe qual mostrar. Post sem
 * tradução aparece em português dentro da moldura em inglês.
 */
export default function BlogPost({ post, corpo, corpoEn }: BlogPostProps) {
  const { t, language } = useLanguage();
  const b = t.blog;
  const traducao = language === "en" ? post.en : null;
  const { title, description, readingMinutes } = traducao ?? post;

  return (
    <section className="px-[5vw] pt-24 pb-16 md:pt-28 md:pb-20">
      <article lang={traducao ? "en" : "pt-BR"} className="max-w-[68ch] mx-auto">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 hover:text-momento-brand transition-colors mb-8"
        >
          {b.backToBlog}
        </Link>

        <span className="text-momento-accent font-bold mb-4 text-base tracking-wider block">
          {b.badge}
        </span>
        <h1 className="font-display font-medium text-[38px] md:text-[52px] leading-[1.02] tracking-[-0.03em] text-black mb-5">
          {title}
        </h1>

        <p className="text-[15px] text-neutral-500 mb-8">
          {formatDate(post.date, language)}
          <span className="mx-2 text-neutral-300">·</span>
          {b.by} {post.author}
          <span className="mx-2 text-neutral-300">·</span>
          {readingMinutes} {b.minRead}
        </p>

        <p className="text-[19px] leading-relaxed text-neutral-600 mb-10">{description}</p>

        <hr className="border-black/10 mb-10" />

        {traducao ? corpoEn : corpo}

        <div className="mt-14 pt-8 border-t border-black/10">
          <Link
            href="/blog"
            className="text-sm font-medium text-momento-brand hover:text-momento-accent transition-colors"
          >
            {b.backToBlog}
          </Link>
        </div>
      </article>
    </section>
  );
}
