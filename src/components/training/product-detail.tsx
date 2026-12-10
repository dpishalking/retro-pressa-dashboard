"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, FileText, Link2, PlayCircle } from "lucide-react";
import { ProductCover } from "@/components/product-cover";
import { createTrainingCatalogSeed } from "@/data/training-seed";
import { TrainingLayout } from "@/components/training/training-layout";
import { useTrainingUser } from "@/components/training/training-context";
import {
  buildProductSections,
  presentationEmbedUrl,
  splitProductMaterials,
  type ProductContentSection
} from "@/lib/training/product-sections";
import { normalizeVideoEmbedUrl } from "@/lib/training/video-embed";
import { productBodyFont, productDisplayFont } from "@/lib/fonts/product-page-fonts";
import { isFinalExamProduct, isOpenEndedQuiz } from "@/lib/training/final-exam";
import type { ProductMaterial, ProductTrainingModule } from "@/types/training";
import { ReadingLayout, SmartReading } from "@/components/onboarding-quiz/step-reading";
import { ZoomImage } from "@/components/reading/zoom-image";
import type { ProductReadingGroup } from "@/lib/reading/product-reading";
import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";

const sectionHeadingClass = "product-heading text-xl font-extrabold text-slate-950 sm:text-2xl";
const sectionLeadClass = "product-lead mt-2 text-slate-600";
const bodyTextClass = "whitespace-pre-line text-slate-700";
const captionClass = "text-base font-semibold text-slate-700";

function RichText({ content }: { content: string }) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);

  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        )
      )}
    </>
  );
}

/** One knowledge-base card: big emoji tile + title, then the content in the reading style. */
function SectionCard({
  id,
  emoji,
  title,
  lead,
  children
}: {
  id?: string;
  emoji: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 sm:p-8">
      <div className="mb-5 flex items-center gap-3 sm:gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-50 text-[26px] leading-none sm:h-14 sm:w-14 sm:text-[30px]" aria-hidden>
          {emoji}
        </span>
        <div className="min-w-0">
          <h2 className={sectionHeadingClass}>{title}</h2>
          {lead ? <p className="mt-0.5 text-[15px] leading-snug text-slate-500">{lead}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function imageBlock(images: ProductMaterial[]): ReadingBlock | null {
  const list = images.filter((image) => image.url).map((image) => ({ src: image.url as string, caption: image.title }));
  return list.length ? { type: "gallery", images: list } : null;
}

function ContentSection({ section, images }: { section: ProductContentSection; images: ProductMaterial[] }) {
  const gallery = imageBlock(images);
  return (
    <SectionCard id={`s-${section.sectionKey}`} emoji={section.emoji} title={section.title}>
      <SmartReading content={section.content} />
      {gallery ? (
        <div className="mt-6">
          <ReadingLayout blocks={[gallery]} />
        </div>
      ) : null}
    </SectionCard>
  );
}

function GroupSection({ group, first }: { group: ProductReadingGroup; first: boolean }) {
  // The quiz opens its first step with the product photo; here the hero already shows the cover.
  const blocks = first && group.blocks[0]?.type === "gallery" ? group.blocks.slice(1) : group.blocks;
  return (
    <SectionCard id={`s-${group.id}`} emoji={group.emoji} title={group.title}>
      <ReadingLayout blocks={blocks} />
    </SectionCard>
  );
}

const GALLERY_FOLDERS = [
  { id: "gallery", emoji: "📸", title: "Как выглядит подарок", lead: "Примеры готовых изданий — чтобы менеджер видел, что получает клиент." },
  { id: "reproduction", emoji: "🖨️", title: "Репродукция", lead: "Дигитальная версия из прошлого на специальной бумаге. Не оригинал со склада." },
  { id: "packaging", emoji: "🎀", title: "Упаковка", lead: "Папка, конверт и упаковка, которые можно подобрать к изданию из даты." }
] as const;

function GiftGallerySection({
  gallery,
  reproduction,
  packaging
}: {
  gallery: ProductMaterial[];
  reproduction: ProductMaterial[];
  packaging: ProductMaterial[];
}) {
  const folders = GALLERY_FOLDERS.map((folder) => ({
    ...folder,
    photos: (folder.id === "reproduction" ? reproduction : folder.id === "packaging" ? packaging : gallery).filter(
      (material) => material.url
    )
  })).filter((folder) => folder.photos.length);

  const [activeId, setActiveId] = useState(folders[0]?.id ?? "gallery");
  const active = folders.find((folder) => folder.id === activeId) ?? folders[0];

  if (!active) return null;

  return (
    <SectionCard id="s-gallery" emoji={active.emoji} title={active.title} lead={active.lead}>
      {folders.length > 1 ? (
        <div className="mb-5 flex flex-wrap gap-2">
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => setActiveId(folder.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${
                folder.id === active.id ? "bg-rose-600 text-white shadow-sm" : "bg-rose-50 text-rose-900 hover:bg-rose-100"
              }`}
            >
              <span aria-hidden>{folder.emoji}</span>
              {folder.title}
              <span className={`rounded-full px-1.5 text-xs ${folder.id === active.id ? "bg-white/25" : "bg-white"}`}>{folder.photos.length}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {active.photos.map((material) => {
          const isWide = material.content === "wide";
          return (
            <figure
              key={material.id}
              className={`flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 ${isWide ? "col-span-2 lg:col-span-3 xl:col-span-4" : ""}`}
            >
              <div className="flex flex-1 items-center justify-center p-2 sm:p-3">
                <ZoomImage
                  src={material.url!}
                  alt={material.title}
                  caption={material.title}
                  className={`mx-auto w-auto max-w-full rounded-lg object-contain shadow-sm ${isWide ? "max-h-[420px]" : "max-h-[220px] sm:max-h-[300px]"}`}
                />
              </div>
              <figcaption className="px-3 pb-3 text-center text-[12.5px] font-medium leading-snug text-slate-500">{material.title}</figcaption>
            </figure>
          );
        })}
      </div>
    </SectionCard>
  );
}

function isLocalVideoUrl(url?: string | null) {
  const value = url?.trim() ?? "";
  if (!value || /^https?:\/\//i.test(value)) return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value);
}

function VideoBlock({ material, hideTitle = false }: { material: ProductMaterial; hideTitle?: boolean }) {
  const sourceUrl = material.url ?? material.embedUrl;
  const localVideoUrl = isLocalVideoUrl(sourceUrl) ? sourceUrl!.trim() : "";
  const embedUrl = localVideoUrl ? "" : normalizeVideoEmbedUrl(material.embedUrl ?? material.url);
  const isShorts =
    (material.url ?? material.embedUrl ?? "").includes("/shorts/") || material.content === "shorts";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--line)]">
      {!hideTitle ? (
        <div className={`border-b border-[var(--line)] bg-slate-50 px-4 py-3 ${captionClass}`}>
          {material.title}
        </div>
      ) : null}
      {localVideoUrl ? (
        <div
          className={`bg-black ${
            material.content === "shorts" || material.content === "vertical"
              ? "mx-auto aspect-[9/16] max-w-sm"
              : "aspect-video"
          }`}
        >
          <video
            src={localVideoUrl}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full"
            title={material.title}
          />
        </div>
      ) : embedUrl ? (
        <div className={`bg-black ${isShorts ? "mx-auto aspect-[9/16] max-w-sm" : "aspect-video"}`}>
          <iframe
            src={embedUrl}
            title={material.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center bg-slate-50 px-6 text-center">
          <PlayCircle size={34} className="text-rose-500" />
          <p className="mt-3 text-base font-black text-slate-900">{material.title}</p>
          <p className={`mt-2 max-w-xl ${bodyTextClass} text-slate-600`}>
            {material.content ?? "Сюда добавим видеоразбор для учеников и менеджеров."}
          </p>
          <p className="mt-4 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-500">
            Видео скоро появится
          </p>
        </div>
      )}
    </div>
  );
}

function VideoSection({ materials }: { materials: ProductMaterial[] }) {
  if (!materials.length) return null;

  return (
    <SectionCard id="s-video" emoji="🎬" title="Видеообучение">
      <div className="space-y-4">
        {materials.map((material) => (
          <VideoBlock key={material.id} material={material} />
        ))}
      </div>
    </SectionCard>
  );
}

function ReviewsSection({ materials }: { materials: ProductMaterial[] }) {
  if (!materials.length) return null;

  return (
    <SectionCard id="s-reviews" emoji="⭐" title="Отзывы клиентов" lead="Короткие видео — можно отправить клиенту как доказательство.">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {materials.map((material) => (
          <VideoBlock key={material.id} material={material} hideTitle />
        ))}
      </div>
    </SectionCard>
  );
}

function PresentationSection({ product }: { product: ProductTrainingModule }) {
  const embedUrl = presentationEmbedUrl(product.presentationUrl);
  if (!embedUrl) return null;

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-[var(--line)] px-6 py-5 sm:px-8">
        <h2 className={`${sectionHeadingClass} flex items-center gap-3`}><span aria-hidden>📊</span>Презентация продукта</h2>
        <p className={sectionLeadClass}>Слайды из Google Presentations для этого продукта.</p>
      </div>
      <div className="aspect-[16/10] bg-slate-100">
        <iframe
          src={embedUrl}
          title={`Презентация: ${product.title}`}
          className="h-full w-full"
          allowFullScreen
        />
      </div>
      {product.presentationUrl ? (
        <div className="border-t border-[var(--line)] px-6 py-3">
          <a
            href={product.presentationUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-base font-semibold text-blue-700 hover:text-blue-800"
          >
            Открыть презентацию в Google Slides
            <ExternalLink size={14} />
          </a>
        </div>
      ) : null}
    </section>
  );
}

function ExtraMaterialItem({ material }: { material: ProductMaterial }) {
  if (material.type === "image" && material.url) {
    return (
      <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 p-2">
        <ZoomImage src={material.url} alt={material.title} caption={material.title} className="mx-auto max-h-72 w-auto max-w-full rounded-lg object-contain" />
        <figcaption className={`px-2 pt-2 text-center text-[13px] font-medium text-slate-500`}>{material.title}</figcaption>
      </figure>
    );
  }

  if (material.type === "document" && material.url) {
    return (
      <a
        href={material.url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between rounded-xl border border-[var(--line)] px-4 py-3 hover:bg-slate-50"
      >
        <span className={`flex items-center gap-3 ${captionClass} text-slate-800`}>
          <FileText size={18} className="text-blue-600" />
          {material.title}
        </span>
        <ExternalLink size={16} className="text-slate-400" />
      </a>
    );
  }

  if (material.type === "link" && material.url) {
    return (
      <a
        href={material.url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between rounded-xl border border-[var(--line)] px-4 py-3 hover:bg-slate-50"
      >
        <span className={`flex items-center gap-3 ${captionClass} text-slate-800`}>
          <Link2 size={18} className="text-violet-600" />
          {material.title}
        </span>
        <ExternalLink size={16} className="text-slate-400" />
      </a>
    );
  }

  if (material.type === "text" && material.content) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
        <p className="mb-4 flex items-center gap-2 text-[17px] font-black text-slate-950">
          <span aria-hidden>📌</span>
          {material.title}
        </p>
        <SmartReading content={material.content} />
      </div>
    );
  }

  return null;
}

function ExtraMaterialsSection({ materials }: { materials: ProductMaterial[] }) {
  if (!materials.length) return null;

  const images = materials.filter((material) => material.type === "image");
  const others = materials.filter((material) => material.type !== "image");

  return (
    <SectionCard id="s-extras" emoji="📎" title="Дополнительные материалы">
      {images.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {images.map((material) => (
            <ExtraMaterialItem key={material.id} material={material} />
          ))}
        </div>
      ) : null}
      {others.length ? (
        <div className={`space-y-4 ${images.length ? "mt-4" : "mt-4"}`}>
          {others.map((material) => (
            <ExtraMaterialItem key={material.id} material={material} />
          ))}
        </div>
      ) : null}
    </SectionCard>
  );
}

function ProductDetailContent({ productId }: { productId: string }) {
  const { user } = useTrainingUser();
  const fallbackProduct = useMemo(
    () => createTrainingCatalogSeed().products.find((item) => item.id === productId) ?? null,
    [productId]
  );
  const [product, setProduct] = useState<ProductTrainingModule | null>(fallbackProduct);
  const [reading, setReading] = useState<ProductReadingGroup[] | undefined>(undefined);

  useEffect(() => {
    fetch(`/api/training/products/${productId}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { product: ProductTrainingModule; reading?: ProductReadingGroup[] }) => {
        if (data?.product) {
          setProduct(data.product);
          setReading(data.reading?.length ? data.reading : undefined);
        }
      })
      .catch(() => {
        if (fallbackProduct) {
          setProduct(fallbackProduct);
        }
      });
  }, [fallbackProduct, productId]);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/training/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, productId, action: "start" })
    });
  }, [productId, user]);

  if (!product) {
    return <div className="card p-8 text-sm text-slate-600">Загрузка материала...</div>;
  }

  const sections = buildProductSections(product);
  const { videos, reviews, gallery, reproduction, packaging, extras } = splitProductMaterials(product.materials);
  const hasQuiz = product.questions.length > 0;

  // Section photos from the catalog (not the cover again), shown inside their section.
  const cover = product.coverImage?.trim();
  const sectionImages = (key: string) =>
    product.materials
      .filter((material) => material.type === "image" && material.url && material.sectionKey === key && material.url !== cover)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  const nav: Array<{ id: string; emoji: string; title: string }> = [
    ...(videos.length ? [{ id: "s-video", emoji: "🎬", title: "Видео" }] : []),
    ...(reading
      ? reading.map((group) => ({ id: `s-${group.id}`, emoji: group.emoji, title: group.title }))
      : sections.map((section) => ({ id: `s-${section.sectionKey}`, emoji: section.emoji, title: section.title }))),
    ...(gallery.length || reproduction.length || packaging.length ? [{ id: "s-gallery", emoji: "📸", title: "Фото" }] : []),
    ...(reviews.length ? [{ id: "s-reviews", emoji: "⭐", title: "Отзывы" }] : []),
    ...(extras.length ? [{ id: "s-extras", emoji: "📎", title: "Материалы" }] : []),
    { id: "s-quiz", emoji: "📝", title: "Тест" }
  ];

  return (
    <div className={`product-page space-y-5 ${productBodyFont.className} ${productDisplayFont.variable}`}>
      <section className="card overflow-hidden">
        <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ProductCover
            src={product.coverImage}
            alt={product.title}
            className="aspect-[4/3] w-full md:aspect-auto md:h-full md:min-h-[320px]"
            sizes="(max-width: 768px) 100vw, 45vw"
            priority
          />
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-rose-700">
              <span aria-hidden>📚</span> База знаний · продукт
            </p>
            <h1 className="product-heading text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">{product.title}</h1>
            {product.shortDescription ? (
              <p className="product-lead mt-4 text-[17px] leading-relaxed text-slate-600">{product.shortDescription}</p>
            ) : null}
          </div>
        </div>
      </section>

      <nav aria-label="Разделы продукта" className="sticky top-2 z-20 -mx-1 overflow-x-auto px-1 py-1">
        <div className="flex w-max gap-2 rounded-2xl border border-[var(--line)] bg-white/90 p-2 shadow-sm backdrop-blur">
          {nav.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-stone-50 px-3 py-1.5 text-[13.5px] font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <span aria-hidden>{item.emoji}</span>
              {item.title}
            </a>
          ))}
        </div>
      </nav>

      <VideoSection materials={videos} />

      {reading
        ? reading.map((group, index) => <GroupSection key={group.id} group={group} first={index === 0} />)
        : sections.map((section) => (
            <ContentSection key={section.sectionKey} section={section} images={sectionImages(section.sectionKey)} />
          ))}

      <GiftGallerySection gallery={gallery} reproduction={reproduction} packaging={packaging} />

      <ReviewsSection materials={reviews} />

      <PresentationSection product={product} />
      <ExtraMaterialsSection materials={extras} />

      <SectionCard id="s-quiz" emoji="📝" title="Проверьте себя">
        {hasQuiz ? (
          <Link
            href={`/training/products/${product.id}/quiz`}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-base font-bold text-white hover:bg-rose-700"
          >
            <PlayCircle size={18} />
            Перейти к тесту
          </Link>
        ) : (
          <p className={bodyTextClass}>Тест для этого продукта ещё не добавлен администратором.</p>
        )}
        <p className="mt-3 text-sm text-slate-500">
          {isOpenEndedQuiz(product) ? "Ответьте своими словами, без вариантов." : `Проходной балл: ${product.passingScore}%`}
        </p>
      </SectionCard>
    </div>
  );
}

export function ProductDetail({ productId }: { productId: string }) {
  const isFinal = isFinalExamProduct(productId);
  return (
    <TrainingLayout
      backHref={isFinal ? "/training" : "/training/products"}
      backLabel={isFinal ? "К обучению" : "К списку продуктов"}
    >
      <ProductDetailContent productId={productId} />
    </TrainingLayout>
  );
}
