"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronDown, ClipboardList, Clock, CreditCard, Download, ExternalLink, Landmark, Mail, MapPin, MessageCircle, MessagesSquare, Music, Newspaper, Pencil, Plus, Receipt, Save, Search, Send, ShoppingBag, PenLine, Sparkles, Target, Trash2, Truck, UserRound, X } from "lucide-react";
import Link from "next/link";
import { generateId } from "@/lib/training/id";
import { normalizeVideoEmbedUrl } from "@/lib/training/video-embed";
import { useTrainingUser } from "@/components/training/training-context";
import { SmartReading } from "@/components/onboarding-quiz/step-reading";
import type {
  KnowledgeBaseCatalog,
  KnowledgeBaseEntry,
  KnowledgeBaseMediaType
} from "@/types/training";

function emptyEntry(sortOrder: number): KnowledgeBaseEntry {
  return {
    id: generateId("kb"),
    question: "",
    answer: "",
    category: "",
    mediaType: "none",
    mediaUrl: "",
    embedUrl: "",
    sortOrder
  };
}

const LIVE_LINKS = [
  {
    label: "Интернет-магазин (Европа)",
    description: "retropressa.com",
    href: "https://retropressa.com/ru/",
    Icon: ShoppingBag
  },
  {
    label: "Интернет-магазин (Беларусь)",
    description: "retropressa.net",
    href: "https://retropressa.net/ru/",
    Icon: ShoppingBag
  },
  {
    label: "Сервис для написания статей",
    description: "pressa-scribe.lovable.app",
    href: "https://pressa-scribe.lovable.app/",
    Icon: PenLine
  },
  {
    label: "Бот для написания статей",
    description: "t.me/retro_writer_bot",
    href: "https://t.me/retro_writer_bot",
    Icon: Send
  },
  {
    label: "Номера заказов (Европа)",
    description: "admin5.profita.biz",
    href: "https://admin5.profita.biz/",
    Icon: ClipboardList
  },
  {
    label: "Заказы (Беларусь)",
    description: "crm5.profita.biz",
    href: "https://crm5.profita.biz/",
    Icon: ClipboardList
  },
  {
    label: "Создание сценария поздравления",
    description: "familia-studio.com",
    href: "https://familia-studio.com/presentation/scenario",
    Icon: Pencil
  },
  {
    label: "Оживи",
    description: "memory-boost.com",
    href: "https://memory-boost.com/#how",
    Icon: Sparkles
  }
] as const;

const SITE_LINKS = [
  {
    label: "Газеты и журналы",
    description: "retro-pressa.com/ru",
    href: "https://retro-pressa.com/ru/",
    Icon: Newspaper
  },
  {
    label: "Газеты и журналы",
    description: "retro-pressa.com/ru/new",
    href: "https://retro-pressa.com/ru/new",
    Icon: Newspaper
  },
  {
    label: "Газеты и журналы",
    description: "retro-pressa.com/life",
    href: "https://retro-pressa.com/life",
    Icon: Newspaper
  },
  {
    label: "Глянцевый журнал для мужчины",
    description: "familia-studio.com/gift2man",
    href: "https://familia-studio.com/gift2man",
    Icon: UserRound
  },
  {
    label: "Открытка «Я родился»",
    description: "giftboost.website/letter",
    href: "https://giftboost.website/letter",
    Icon: Mail
  },
  {
    label: "Книги жизни / книга воспоминаний",
    description: "giftboost.website/lifehistory",
    href: "https://giftboost.website/lifehistory",
    Icon: BookOpen
  },
  {
    label: "Песня",
    description: "giftboost.website/pesnya",
    href: "https://giftboost.website/pesnya",
    Icon: Music
  },
  {
    label: "Архитектура подарка",
    description: "familia-studio.com/familypress/architecture",
    href: "https://familia-studio.com/familypress/architecture",
    Icon: Landmark
  },
  {
    label: "Персонализированный глянцевый журнал",
    description: "yourstorymagazine.com",
    href: "https://yourstorymagazine.com/",
    Icon: Sparkles
  }
] as const;

function PlaybooksSection() {
  return (
    <section className="card border-blue-200 bg-blue-50/50 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <Target size={22} />
          </span>
          <div>
            <h2 className="text-xl font-black text-slate-950">Как продавали успешные менеджеры</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Простая памятка: назвать цену, помочь выбрать и сразу предложить оформить заказ. Для новых менеджеров и для разбора с руководителем.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a
            href="/training/zabkova-kak-prodavali.pdf"
            download="Как продавали успешные менеджеры.pdf"
            className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            Скачать PDF
          </a>
          <Link
            href="/training/playbooks/zabkova-close"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Открыть памятку
          </Link>
        </div>
      </div>
    </section>
  );
}

function AbcdeMemoSection() {
  return (
    <section className="card border-blue-200 bg-blue-50/50 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <BookOpen size={22} />
          </span>
          <div>
            <h2 className="text-xl font-black text-slate-950">ABCDE — рабочая памятка менеджера</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Короткая памятка по сегментации клиентов. Для ежедневной работы в диалогах.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a
            href="/training/abcde/manager-memo.pdf"
            download="ABCDE — рабочая памятка менеджера.pdf"
            className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            Скачать PDF
          </a>
        </div>
      </div>
    </section>
  );
}

function LiveLinksSection() {
  return (
    <section className="card border-rose-200 bg-rose-50/60 p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-950">Боевые ссылки</h2>
          <p className="mt-1 text-sm text-slate-600">Сервисы, которыми менеджеры пользуются каждый день.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {LIVE_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 transition hover:border-rose-300 hover:bg-rose-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
              <link.Icon size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-black text-slate-950">{link.label}</span>
              <span className="block truncate text-xs text-slate-500">{link.description}</span>
            </span>
            <ExternalLink size={16} className="shrink-0 text-slate-400 group-hover:text-rose-600" />
          </a>
        ))}
        <a
          href="/training/abcde/segmentation.pdf"
          download="Сегментация ABCDE.pdf"
          className="group flex items-center gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 transition hover:border-rose-300 hover:bg-rose-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
            <BookOpen size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-black text-slate-950">Сегментация ABCDE</span>
            <span className="block truncate text-xs text-slate-500">Скачать презентацию</span>
          </span>
          <Download size={16} className="shrink-0 text-slate-400 group-hover:text-rose-600" />
        </a>
      </div>
    </section>
  );
}

function SiteLinksSection() {
  return (
    <section className="card border-emerald-200 bg-emerald-50/60 p-6">
      <div>
        <h2 className="text-xl font-black text-slate-950">Наши сайты</h2>
        <p className="mt-1 text-sm text-slate-600">Что видит клиент: витрины и лендинги по продуктам.</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {SITE_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 transition hover:border-emerald-300 hover:bg-emerald-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <link.Icon size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-black text-slate-950">{link.label}</span>
              <span className="block truncate text-xs text-slate-500">{link.description}</span>
            </span>
            <ExternalLink size={16} className="shrink-0 text-slate-400 group-hover:text-emerald-700" />
          </a>
        ))}
      </div>
    </section>
  );
}

function PaymentField({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm leading-relaxed text-slate-700">
      <span className="font-bold text-slate-900">{label}: </span>
      <span className="break-all font-mono">{value}</span>
    </p>
  );
}

const CITY_ROUTING_ROWS = [
  {
    orderType: "Репродукции и поздравительные газеты",
    city: "Рига",
    watchers: "Галина Кулиш, Ольга Козлова",
    designer: "Татьяна"
  },
  {
    orderType: "Репродукции и поздравительные газеты",
    city: "Минск",
    watchers: "Тигран, Ольга",
    designer: "Татьяна"
  },
  {
    orderType: "Оригиналы",
    city: "Рига",
    watchers: "Галина",
    designer: "—"
  },
  {
    orderType: "Оригиналы",
    city: "Минск",
    watchers: "Тигран",
    designer: "—"
  }
] as const;

function CityRoutingSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
            <MapPin size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">
              Инструкция по коммуникации: распределение по городам
            </span>
            <span className="block text-sm text-slate-600">Кого подключать к заказу в зависимости от типа и города.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="border-t border-[var(--line)] px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-700">
            При оформлении заказа определите тип изделия и город производства — от этого зависит, кого
            подключать к работе.
          </p>
          <div className="table-scroll mt-4">
            <table>
              <thead>
                <tr>
                  <th>Тип заказа</th>
                  <th>Город</th>
                  <th>Наблюдатели / ответственные</th>
                  <th>Дизайнер</th>
                </tr>
              </thead>
              <tbody>
                {CITY_ROUTING_ROWS.map((row, index) => (
                  <tr key={`${row.orderType}-${row.city}-${index}`}>
                    <td className="whitespace-normal font-semibold text-slate-900">{row.orderType}</td>
                    <td className="whitespace-normal">{row.city}</td>
                    <td className="whitespace-normal">{row.watchers}</td>
                    <td className="whitespace-normal">{row.designer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const CHAT_ROUTING_ROWS = [
  ["Региональная репродукция", "Александр / чат «Репродукция»", "Наличие, дата, возможность изготовления, сроки"],
  ["Поиск информации о человеке", "Александр / «Репродукция»", "Возможность поиска"],
  ["Скан репродукции", "«Репродукция»", "Возможность предоставить скан"],
  ["Доставка по РФ", "«Минск»", "Стоимость и сроки"],
  ["Доставка по Казахстану", "«Минск»", "Стоимость и сроки"],
  ["Доставка по РБ", "«Минск»", "Стоимость и сроки"],
  ["Фото оригинала из Минска", "«Минск»", "Фото издания"],
  ["Заказ / отправка из Минска", "Ксения / «Минск»", "Статус заказа, отправка, трек-номер"],
  ["Фото оригинала из Риги", "Евгений / WhatsApp", "Фото издания"],
  ["Отзыв клиента", "Чат «Отзывы»", "Передать полученный отзыв"],
  ["Передача клиента Мурату", "Битрикс24 + SmartDesk + таблица", "Изменить ответственного и заполнить контакты"]
] as const;

function ChatWorkAlgorithmSection() {
  const [open, setOpen] = useState(false);
  const headingClass = "text-lg font-black text-slate-950";
  const textClass = "text-base leading-relaxed text-slate-700";
  const listClass = "mt-2 list-disc space-y-1 pl-5 text-base leading-relaxed text-slate-700";
  const cardClass = "rounded-xl border border-[var(--line)] bg-slate-50 p-4";

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <MessagesSquare size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">
              Алгоритм работы в чатах: кто за что отвечает
            </span>
            <span className="block text-sm text-slate-600">
              Куда писать по репродукциям, Минску, фото оригиналов, отзывам и оплате.
            </span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <div className={cardClass}>
            <h3 className={headingClass}>1. Репродукция — рабочий чат</h3>
            <p className={`mt-2 ${textClass}`}>
              Менеджер обращается в чат «Репродукция», если клиент интересуется:
            </p>
            <ul className={listClass}>
              <li>региональным изданием;</li>
              <li>репродукцией газеты/журнала;</li>
              <li>возможностью изготовить издание за конкретную дату;</li>
              <li>сроками изготовления;</li>
              <li>дополнительной информацией по содержанию издания.</li>
            </ul>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 1. Проверить наличие и возможность изготовления</p>
            <p className={`mt-2 ${textClass}`}>Если клиент интересуется региональным изданием: менеджер → Александр.</p>
            <p className={`mt-2 ${textClass}`}>Запрашиваем:</p>
            <ul className={listClass}>
              <li>есть ли нужное региональное издание;</li>
              <li>за какую дату доступно;</li>
              <li>возможно ли изготовление;</li>
              <li>ориентировочные сроки.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              После получения информации менеджер возвращается к клиенту и продолжает коммуникацию.
            </p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 2. Если клиенту нужен поиск информации о человеке</p>
            <p className={`mt-2 ${textClass}`}>Это отдельная платная услуга. Стоимость стартового комплекта — 40 €.</p>
            <p className={`mt-2 ${textClass}`}>В стартовый комплект входит поиск упоминания:</p>
            <ul className={listClass}>
              <li>за какой месяц;</li>
              <li>за какой год;</li>
              <li>по какой дате/периоду было найдено упоминание.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>Дополнительный поиск выполняется по отдельному запросу клиента.</p>
            <p className={`mt-2 ${textClass}`}>Менеджер не обещает клиенту результат поиска до уточнения возможности.</p>
            <p className={`mt-4 font-bold text-slate-900`}>
              Шаг 3. Если клиент просит скан/просмотр содержимого репродукции
            </p>
            <p className={`mt-2 ${textClass}`}>
              Если клиент хочет заранее посмотреть, что было опубликовано в издании:
            </p>
            <ul className={listClass}>
              <li>сначала уточнить возможность предоставления скана;</li>
              <li>не обещаем клиенту скан автоматически;</li>
              <li>
                запрос передаём в чат «Репродукция» и после получения ответа сообщаем клиенту доступные варианты.
              </li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>2. Минск — рабочий чат</h3>
            <p className={`mt-2 ${textClass}`}>
              Чат используется для вопросов, связанных с Минским офисом, оригинальными изданиями и отправками.
            </p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 1. Стоимость и сроки доставки</p>
            <p className={`mt-2 ${textClass}`}>
              Если клиент находится в России, Казахстане или Беларуси и необходимо уточнить стоимость или срок
              доставки: менеджер → чат «Минск».
            </p>
            <p className={`mt-2 ${textClass}`}>Запрашиваем:</p>
            <ul className={listClass}>
              <li>стоимость доставки;</li>
              <li>ориентировочный срок;</li>
              <li>возможность отправки по нужному направлению.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>Полученную информацию передаём клиенту.</p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 2. Фото оригинальных изданий</p>
            <p className={`mt-2 ${textClass}`}>
              Если клиент хочет увидеть фото оригинального издания, находящегося в Минском офисе: менеджер → чат
              «Минск». Запрашиваем актуальные фотографии нужного издания. После получения фото менеджер отправляет их
              клиенту в диалоге.
            </p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 3. Коммуникация с Ксенией</p>
            <p className={`mt-2 ${textClass}`}>Через чат «Минск» осуществляется коммуникация с Ксенией по вопросам:</p>
            <ul className={listClass}>
              <li>информации по заказу;</li>
              <li>отправки заказа из Минска;</li>
              <li>трек-номера;</li>
              <li>статуса отправки;</li>
              <li>других вопросов, связанных с заказами из Минского офиса.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              Менеджер передаёт Ксении необходимую информацию по заказу и после получения ответа возвращается к
              клиенту.
            </p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>3. Евгений — WhatsApp +37120739750</h3>
            <p className={`mt-2 font-bold text-slate-900`}>Фото оригинальных изданий из Риги</p>
            <p className={`mt-2 ${textClass}`}>
              Если клиенту необходимо предоставить фото оригинального издания, которое находится в Рижском офисе:
              менеджер → Евгений (WhatsApp). Запрашиваем фотографии нужного издания.
            </p>
            <p className={`mt-2 ${textClass}`}>После получения фото:</p>
            <ul className={listClass}>
              <li>проверяем, что фотографии соответствуют нужному изданию;</li>
              <li>отправляем их клиенту;</li>
              <li>продолжаем продажу в основном клиентском чате.</li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>4. Действия после оплаты клиента</h3>
            <p className={`mt-2 ${textClass}`}>
              После того как клиент оплатил заказ на репродукцию, менеджер должен обязательно передать информацию
              ответственным.
            </p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 1. Сообщить Александру</p>
            <p className={`mt-2 ${textClass}`}>Менеджер → чат «Репродукция». Передать:</p>
            <ul className={listClass}>
              <li>№ заказа;</li>
              <li>статус: оплачено;</li>
              <li>название издания;</li>
              <li>дату издания.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>Пример:</p>
            <p className={`mt-1 ${textClass}`}>
              Заказ №12345
              <br />
              Оплачено
              <br />
              Газета «...»
              <br />
              Дата: 15.05.1987
            </p>
            <p className={`mt-4 font-bold text-slate-900`}>Шаг 2. Передать информацию Гале</p>
            <p className={`mt-2 ${textClass}`}>
              Информацию по оплаченному заказу обязательно внести в комментарии к сделке в Битрикс24.
            </p>
            <p className={`mt-2 ${textClass}`}>В комментарии указать:</p>
            <ul className={listClass}>
              <li>№ заказа;</li>
              <li>факт оплаты;</li>
              <li>название издания;</li>
              <li>дату издания;</li>
              <li>при необходимости дополнительные договорённости с клиентом.</li>
            </ul>
            <p className={`mt-4 font-bold text-slate-900`}>Если заказ срочный</p>
            <p className={`mt-2 ${textClass}`}>Помимо комментария в сделке:</p>
            <ul className={listClass}>
              <li>продублировать информацию Гале в личном сообщении;</li>
              <li>либо отметить информацию в группе/чате «Репродукция».</li>
            </ul>
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-base leading-relaxed text-amber-900">
              Важно: дублирование используется именно для срочных заказов, чтобы информация не потерялась и была
              замечена вовремя.
            </p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>5. Чат «Отзывы»</h3>
            <p className={`mt-2 ${textClass}`}>Чат используется для сбора отзывов клиентов.</p>
            <p className={`mt-2 ${textClass}`}>
              Если менеджер получил от клиента отзыв, менеджер самостоятельно отправляет отзыв в чат «Отзывы».
            </p>
            <p className={`mt-2 ${textClass}`}>Желательно передавать:</p>
            <ul className={listClass}>
              <li>текст отзыва;</li>
              <li>скриншот, если отзыв получен в виде сообщения;</li>
              <li>фото/видео клиента, если клиент его предоставил;</li>
              <li>при необходимости информацию о заказе.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>Отзывы не оставляем только в личном диалоге с клиентом.</p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>6. Краткая схема: к кому обращаемся</h3>
            <div className="table-scroll mt-3">
              <table>
                <thead>
                  <tr>
                    <th>Вопрос</th>
                    <th>Куда обращаемся</th>
                    <th>Что уточняем/получаем</th>
                  </tr>
                </thead>
                <tbody>
                  {CHAT_ROUTING_ROWS.map((row) => (
                    <tr key={row[0]}>
                      <td className="whitespace-normal font-semibold text-slate-900">{row[0]}</td>
                      <td className="whitespace-normal">{row[1]}</td>
                      <td className="whitespace-normal">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>7. Главный принцип</h3>
            <p className={`mt-2 ${textClass}`}>
              Менеджер отвечает не только за коммуникацию с клиентом, но и за передачу информации следующему
              ответственному.
            </p>
            <p className={`mt-2 ${textClass}`}>
              Если для ответа клиенту необходимо получить информацию от другого сотрудника:
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-base leading-relaxed text-slate-700">
              <li>Менеджер фиксирует запрос.</li>
              <li>Передаёт его ответственному сотруднику.</li>
              <li>Получает информацию.</li>
              <li>Возвращается к клиенту.</li>
              <li>Фиксирует важную информацию в Битрикс24.</li>
            </ol>
            <p className={`mt-2 ${textClass}`}>
              Нельзя оставлять вопрос клиента без движения только потому, что ответ зависит от другого сотрудника.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function WhatsappArchiveSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-600">
            <MessageCircle size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">
              Запросы клиентов по оригиналам и репродукциям
            </span>
            <span className="block text-sm text-slate-600">Куда писать по фото оригиналов и репродукциям.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-lg font-black text-slate-900">Чем оригинал отличается от репродукции</h3>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Издание из даты бывает в двух физических вариантах. Оригинал — настоящий архивный экземпляр со
              склада. Репродукция — дигитальная версия выпуска из прошлого, распечатанная на специальной бумаге
              в натуральную величину. Её предлагают, когда оригинала на складе нет или клиенту достаточно
              печатной копии.
            </p>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Репродукция бывает газетной и журнальной; региональные издания уточняют через чат «Репродукция».
              Это не поздравительная газета (внутри нет фото и текста клиента) и не «Дигитальная версия» (файл
              без печати).
            </p>
          </div>

          <figure className="mx-auto w-full max-w-xs overflow-hidden rounded-xl border border-[var(--line)] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/training/knowledge-base/original-reproduction-flow.png"
              alt="Инфографика: запрос клиента — оригинал или репродукция"
              className="w-full"
            />
          </figure>

          <div>
            <p className="text-lg font-bold text-slate-900">Сначала определите, к какому офису относится заказ:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-lg leading-relaxed text-slate-700">
              <li>
                заказ с retropressa.com — рижский офис; запросы по оригиналам отправляем в WhatsApp-группу
                «Архив»;
              </li>
              <li>
                заказ с retropressa.net — минский офис; запросы по оригиналам отправляем в Telegram-группу
                «Минск».
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-lg font-black text-slate-900">Если клиент просит фото оригинала</h3>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Например, клиент хочет увидеть, как выглядела газета или что было напечатано в журнале в
              конкретную дату.
            </p>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Отправьте запрос в нужную группу и отметьте ответственного:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-lg leading-relaxed text-slate-700">
              <li>Рига — Женя;</li>
              <li>Минск — Екатерина.</li>
            </ul>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">В сообщении обязательно укажите:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-lg leading-relaxed text-slate-700">
              <li>дату;</li>
              <li>название газеты или журнала;</li>
              <li>что именно клиент просит найти или сфотографировать.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-lg font-black text-slate-900">
              Если клиент просит репродукцию, которой нет в интернет-магазине
            </h3>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Напишите Саше и уточните, выходила ли такая газета за нужную дату.
            </p>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Не обещайте клиенту наличие репродукции, пока не получите подтверждение. После ответа Саши
              сообщите клиенту, возможна ли репродукция, и согласуйте дальнейшие шаги.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function InvoiceInstructionSection() {
  const [open, setOpen] = useState(false);

  const headingClass = "text-lg font-black text-slate-950";
  const textClass = "text-base leading-relaxed text-slate-700";
  const listClass = "mt-2 list-disc space-y-1 pl-5 text-base leading-relaxed text-slate-700";
  const cardClass = "rounded-xl border border-[var(--line)] bg-slate-50 p-4";

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
            <Receipt size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">
              Инструкция: выставление и закрытие счетов
            </span>
            <span className="block text-sm text-slate-600">Как выставить счёт, вести подкарточку и закрыть оплату.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <div className={cardClass}>
            <h3 className={headingClass}>Счёт клиенту можно выставить двумя способами</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-base leading-relaxed text-slate-700">
              <li>Через интернет-магазин — для оригинальных изданий.</li>
              <li>Через Битрикс — для изданий, которых нет в интернет-магазине.</li>
            </ol>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>После отправки счёта клиенту</h3>
            <p className={`mt-2 ${textClass}`}>
              Независимо от того, где был выставлен счёт, в сделке необходимо создать подкарточку счёта.
            </p>
            <p className={`mt-2 ${textClass}`}>В подкарточке указываются:</p>
            <ul className={listClass}>
              <li>сумма заказа;</li>
              <li>данные клиента.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              После создания переведите подкарточку счёта на этап «Отправлено клиенту».
            </p>
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-base leading-relaxed text-amber-900">
              🚨 Этот счёт не нужно дополнительно отправлять клиенту. Подкарточка нужна только для
              внутреннего учёта: чтобы видеть, сколько счетов выставлено, оплачено, не оплачено или
              аннулировано.
            </p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Когда клиент оплатил счёт</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-base leading-relaxed text-slate-700">
              <li>Дождитесь подтверждения оплаты от Анны.</li>
              <li>Откройте подкарточку счёта в сделке.</li>
              <li>Перед завершением проверьте, что дата завершения установлена на сегодняшний день.</li>
              <li>Выберите способ оплаты, которым клиент оплатил заказ.</li>
              <li>Нажмите «Завершить».</li>
            </ol>
            <p className={`mt-2 ${textClass}`}>После этого счёт будет отмечен в системе как оплаченный. 💰</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ProductionTimingSection() {
  const [open, setOpen] = useState(false);

  const headingClass = "text-lg font-black text-slate-950";
  const listClass = "mt-2 list-disc space-y-1 pl-5 text-base leading-relaxed text-slate-700";
  const cardClass = "rounded-xl border border-[var(--line)] bg-slate-50 p-4";

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
            <Clock size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">Сроки изготовления и доставки</span>
            <span className="block text-sm text-slate-600">Общий срок = изготовление + доставка в страну клиента.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-base leading-relaxed text-amber-900">
            🚨 Клиенту всегда называем общий срок: срок изготовления + срок доставки в его страну.
          </p>

          <div className={cardClass}>
            <h3 className={headingClass}>Сроки изготовления</h3>
            <ul className={listClass}>
              <li>Оригинал — сбор и отправка в течение 1 рабочего дня.</li>
              <li>Репродукция — 1–7 дней, зависит от качества и вида скана газеты.</li>
              <li>Персонализированный журнал (глянцевый) — от 2 недель.</li>
              <li>Персонализированный выпуск журнала — 7–10 дней.</li>
              <li>Персонализированная газета — 1–3 дня.</li>
              <li>Поздравительная газета — 1–7 дней, зависит от наличия в архиве и качества скана.</li>
              <li>Книга жизни в заголовках газет — от 14 дней.</li>
              <li>Дигитальная версия — 1–7 дней, зависит от наличия издания в архиве.</li>
              <li>Оживление фото — 1–2 рабочих дня.</li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Сроки доставки</h3>
            <ul className={listClass}>
              <li>Страны Балтии — 1–3 дня.</li>
              <li>Европа — 3–10 дней.</li>
              <li>Кипр — около 14 дней, только PUMITY на дом.</li>
              <li>Страны СНГ — 7–14 дней.</li>
              <li>Третьи страны (Америка, Австралия, Азия и др., кроме РФ), национальная почта — 10–20 дней.</li>
            </ul>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-base leading-relaxed text-amber-900">
            ⚠️ По странам СНГ возможны задержки, поэтому не обещайте клиенту срок впритык к дате вручения.
          </p>
        </div>
      ) : null}
    </section>
  );
}

function DeliverySection() {
  const [open, setOpen] = useState(false);

  const headingClass = "text-lg font-black text-slate-950";
  const textClass = "text-base leading-relaxed text-slate-700";
  const listClass = "mt-2 list-disc space-y-1 pl-5 text-base leading-relaxed text-slate-700";
  const cardClass = "rounded-xl border border-[var(--line)] bg-slate-50 p-4";

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
            <Truck size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">Доставка</span>
            <span className="block text-sm text-slate-600">Способы, сроки и стоимость доставки по странам.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-base leading-relaxed text-amber-900">
            🚨 Перед оформлением уточните у клиента страну, город, нужен ли пункт выдачи или доставка на
            адрес, а также дату, к которой нужен заказ.
          </p>

          <div className={cardClass}>
            <h3 className={headingClass}>DPD: Германия и большинство стран ЕС</h3>
            <ul className={listClass}>
              <li>Пункт выдачи / пакомат DPD — 11 EUR, срок 3–6 дней.</li>
              <li>Доставка DPD на дом — 21 EUR, срок 3–6 дней.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              Ссылка для поиска пункта выдачи или пакомата:{" "}
              <a
                href="https://www.dpdgroup.com/be/mydpd/parcel-shops"
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-bold text-blue-600 hover:text-blue-800"
              >
                dpdgroup.com/be/mydpd/parcel-shops
              </a>
            </p>

            <p className="mt-4 text-base font-bold text-slate-900">Италия, Болгария и Норвегия</p>
            <p className={`mt-1 ${textClass}`}>В эти страны DPD доступен только с доставкой на дом:</p>
            <ul className={listClass}>
              <li>DPD на дом — 21 EUR;</li>
              <li>либо PUMITY — 13 EUR, срок 7–14 дней.</li>
            </ul>

            <p className="mt-4 text-base font-bold text-slate-900">Кипр</p>
            <p className={`mt-1 ${textClass}`}>
              Только PUMITY, только на дом. Других вариантов нет — DPD и пункт выдачи не предлагать.
            </p>
            <ul className={listClass}>
              <li>PUMITY на дом — 13 EUR;</li>
              <li>срок — около 14 дней (около 2 недель).</li>
            </ul>

            <p className="mt-4 text-base font-bold text-slate-900">Эстония и Литва</p>
            <ul className={listClass}>
              <li>DPD — 6 EUR, срок 1–3 дня.</li>
            </ul>

            <p className="mt-4 text-base font-bold text-slate-900">Латвия</p>
            <ul className={listClass}>
              <li>DPD в пункт выдачи — 4 EUR;</li>
              <li>DPD на дом — 6 EUR;</li>
              <li>срок доставки — 1–2 дня.</li>
            </ul>

            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <p className="text-base font-bold text-amber-900">Важно: если клиент выбирает DPD на дом</p>
              <p className="mt-1 text-base leading-relaxed text-amber-900">Отправьте клиенту сообщение:</p>
              <p className="mt-2 border-l-4 border-amber-300 pl-3 text-base italic leading-relaxed text-amber-900">
                Спасибо за покупку! Обращаем ваше внимание, что доставка осуществляется курьером DPD до
                двери, при этом курьер совершает только одну попытку вручения. Если в момент доставки
                получателя не окажется дома, посылка будет возвращена отправителю. Просим отнестись к этому
                с пониманием и обеспечить возможность получения заказа в указанный день.
              </p>
            </div>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>PUMITY</h3>
            <ul className={listClass}>
              <li>Стоимость — 13 EUR.</li>
              <li>Срок доставки — 7–14 дней.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              Страны: Казахстан, Азербайджан, Грузия, Турция, Италия, Болгария, Кипр и другие дальние страны.
            </p>
            <p className="mt-4 text-base font-bold text-slate-900">Для Израиля, Англии и Норвегии</p>
            <ul className={listClass}>
              <li>PUMITY — 19 EUR;</li>
              <li>срок — 7–14 дней.</li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Третьи страны, кроме РФ</h3>
            <p className={`mt-2 ${textClass}`}>
              Америка, Австралия, Азия и другие третьи страны. Для России этот тариф не действует: туда
              СДЭК через Минск.
            </p>
            <ul className={listClass}>
              <li>Доставка национальной почтой.</li>
              <li>Срок — 10–20 дней.</li>
              <li>Стоимость — от 15 EUR.</li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Молдова</h3>
            <p className={`mt-2 ${textClass}`}>Предложите клиенту два варианта:</p>
            <ul className={listClass}>
              <li>Novapost — 25 EUR, срок 6–7 дней;</li>
              <li>PUMITY: курьером на адрес или в пункт выдачи — 13 EUR, срок около 10 рабочих дней.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>В обоих случаях посылка отправляется с трек-номером.</p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Россия и Ашхабад: СДЭК через Минск</h3>
            <ul className={listClass}>
              <li>стандартная стоимость — 13 EUR;</li>
              <li>
                для удалённых городов на востоке России может быть 15 EUR — обязательно уточните стоимость до
                того, как назовёте её клиенту;
              </li>
              <li>иногда возможна доставка в Ашхабад.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>
              Доставка в Минск отправляется раз в неделю, обычно в понедельник. К пятнице заказы должны быть
              в офисе. Ближайшую дату отправки уточняйте у Анны.
            </p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Казахстан: СДЭК из Минска</h3>
            <ul className={listClass}>
              <li>доставка СДЭК из Минска — 50 BYN;</li>
              <li>Минск → Казахстан — 7 дней, СДЭК;</li>
              <li>срочная доставка из Минска в Казахстан (Мекус) — 3–4 дня, 30 EUR.</li>
            </ul>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Экспресс-доставка DHL</h3>
            <ul className={listClass}>
              <li>Стоимость — от 50 EUR.</li>
              <li>Срок — 1–5 дней.</li>
            </ul>
            <p className={`mt-2 ${textClass}`}>Предлагайте DHL, если клиенту нужен заказ максимально быстро.</p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Самовывоз в Риге</h3>
            <p className="mt-4 text-base font-bold text-slate-900">Самовывоз</p>
            <p className="mt-1 text-base font-bold text-slate-900">Braslas 24, Rīga, Latvija</p>
            <p className={`mt-1 ${textClass}`}>По будням с 9:00 до 18:00.</p>
          </div>

          <div className={cardClass}>
            <h3 className={headingClass}>Минский офис — доставка по Минску</h3>
            <ul className={listClass}>
              <li>стоимость — 15 BYN;</li>
              <li>срок — 1–4 дня.</li>
            </ul>
            <p className="mt-4 text-base font-bold text-slate-900">Самовывоз</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              г. Минск, ул. Якуба Коласа, 37, офис 52
            </p>
            <p className={`mt-1 ${textClass}`}>По будням с 9:00 до 19:00.</p>
            <p className={`mt-2 ${textClass}`}>
              Ссылка на Яндекс.Карты с фотографиями входа:{" "}
              <a
                href="https://yandex.by/maps/-/CLgVu8jq"
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-bold text-blue-600 hover:text-blue-800"
              >
                yandex.by/maps/-/CLgVu8jq
              </a>
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const CITADELE_COUNTRIES_RULE =
  "Клиенты из Казахстана, Армении, Азербайджана и Узбекистана ни в коем случае не должны оплачивать счета по реквизитам Citadele. Комиссии за такие платежи огромные, и мы уходим в минус. Всегда предлагайте альтернативные способы оплаты (Revolut и т. д.). Если есть вопросы по поводу оплат из этих стран — пишите в группу, поможем.";

function CitadeleCountriesWarning({ className = "" }: { className?: string }) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 sm:p-5 ${className}`}
    >
      <p className="flex items-center gap-2 text-[15px] font-black text-rose-700 sm:text-base">
        <span aria-hidden>⚠️</span> Важно: оплаты из Казахстана, Армении, Азербайджана и Узбекистана
      </p>
      <p className="mt-2 text-sm font-semibold leading-relaxed text-rose-950 sm:text-[15px]">{CITADELE_COUNTRIES_RULE}</p>
    </div>
  );
}

function PaymentMethodsSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card overflow-hidden p-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
            <CreditCard size={20} />
          </span>
          <span>
            <span className="block text-xl font-black text-slate-950">Способы оплаты</span>
            <span className="block text-sm text-slate-600">Реквизиты и ссылки для приёма оплаты.</span>
          </span>
        </span>
        <ChevronDown
          size={22}
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div className="px-6 pb-5">
        <CitadeleCountriesWarning />
      </div>

      {open ? (
        <div className="space-y-4 border-t border-[var(--line)] px-6 py-5">
          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">Часы работы офиса</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">Пн – пт с 9:00 до 18:00</p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Реквизиты — Рига (Европа и Молдова)
            </h3>
            <div className="mt-2 space-y-1">
              <PaymentField label="Получатель" value="BB-Wood SIA" />
              <PaymentField label="Адрес офиса" value="Riga, Braslas 24" />
              <PaymentField label="Банк" value="Citadele Banka" />
              <PaymentField label="SWIFT" value="PARXLV22" />
              <PaymentField label="Счёт" value="LV60PARX0020928050001" />
            </div>
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900">
              Платить могут клиенты из Европы и Молдовы. Другие страны СНГ не должны платить на этот счёт —
              входящий платёж стоит для нас 100 евро.
            </p>
            <CitadeleCountriesWarning className="mt-3" />
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Реквизиты — Минск (Беларусь)
            </h3>
            <div className="mt-2 space-y-1">
              <PaymentField label="Получатель" value="ООО «ДУШЕВНЫЕ ПОДАРКИ»" />
              <PaymentField label="Адрес офиса" value="г. Минск, ул. Якуба Коласа, д. 37, пом. 52" />
              <PaymentField label="УНП" value="193870866" />
              <PaymentField
                label="Расчётный счёт (BYN)"
                value="BY46ALFA30122G94740010270000, ЗАО «Альфа-Банк»"
              />
              <PaymentField label="БИК" value="ALFABY2X" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              <span className="font-bold text-slate-900">Оплата по ЕРИП — дерево ЕРИП: </span>
              Платежи → Платежи ЕРИП → Интернет-магазины/сервисы → A-Z Латинские домены → Retropressa.by.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Банковская сгенерированная ссылка (карта, Google Pay / Apple Pay)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Можно оплачивать из любой страны, банки которой не под санкциями. Revolut-ссылка:
            </p>
            <a
              href="https://checkout.revolut.com/pay/43575188-111a-44c0-be70-8b4cab8a6f5f"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block break-all text-sm font-bold text-blue-600 hover:text-blue-800"
            >
              checkout.revolut.com/pay/43575188-111a-44c0-be70-8b4cab8a6f5f
            </a>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Клиент сам ставит сумму к оплате и вводит номер заказа.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Казахстан — Kaspi Bank (в тенге)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Перед переводом переводим валюту в тенге.
            </p>
            <div className="mt-2 space-y-1">
              <PaymentField label="Получатель" value="Lastovska Anna, АО Kaspi Bank" />
              <PaymentField label="SWIFT" value="CASPKZKA" />
              <PaymentField label="IBAN" value="KZ58722C000108179139" />
              <PaymentField label="Номер карты" value="4400430370483874 — ANNA LASTOVSKA" />
              <PaymentField label="Перевод по номеру телефона" value="+7 747 607 49 65" />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Россия — Т-банк (в рублях)
            </h3>
            <div className="mt-2 space-y-1">
              <PaymentField label="Телефон" value="+7 993 897 50 60" />
              <PaymentField label="Получатель" value="Анна Ластовска" />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">
              Грузия / с карты на карту
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Если клиент из Грузии или хочет оплатить с карты на карту — предлагаем грузинскую карту или
              расчётный счёт в Грузии.
            </p>
            <div className="mt-2 space-y-1">
              <PaymentField label="Счёт (евро и лари)" value="GE18BG0000000544555285 — Anna Lastovska" />
              <PaymentField label="Номер карты" value="4116 3400 8840 3137 — Anna Lastovska" />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">Wise</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Если клиент хочет оплатить через Wise — посылаем ссылку:
            </p>
            <a
              href="https://wise.com/pay/me/annal5395"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-bold text-blue-600 hover:text-blue-800"
            >
              wise.com/pay/me/annal5395
            </a>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Клиент сам ставит сумму к оплате и вводит номер заказа.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-600">PayPal</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Ссылка запрашивается у РОПа или руководителя. Для запроса нужно знать email клиента (на
              который зарегистрирован PayPal) и сумму к оплате.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function EntryMedia({ entry }: { entry: KnowledgeBaseEntry }) {
  if (entry.mediaType === "video") {
    const src = normalizeVideoEmbedUrl(entry.mediaUrl ?? entry.embedUrl);
    if (!src) return null;
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-black">
        <div className="aspect-video">
          <iframe
            src={src}
            title={entry.question}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  if (entry.mediaType === "image" && entry.mediaUrl) {
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={entry.mediaUrl} alt={entry.question} className="w-full object-cover" />
      </div>
    );
  }

  return null;
}

function EntryCard({ entry }: { entry: KnowledgeBaseEntry }) {
  return (
    <section className="card p-6">
      {entry.category ? (
        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-bold uppercase tracking-wide text-slate-600">
          {entry.category}
        </span>
      ) : null}
      <h3 className="mt-3 flex items-start gap-3 text-xl font-black leading-snug text-slate-950 sm:text-2xl">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-xl" aria-hidden>
          ❓
        </span>
        <span className="pt-1">{entry.question}</span>
      </h3>
      {entry.answer ? (
        <div className="mt-4">
          <SmartReading content={entry.answer} />
        </div>
      ) : null}
      <EntryMedia entry={entry} />
    </section>
  );
}

function EntryEditor({
  entry,
  index,
  onChange,
  onRemove
}: {
  entry: KnowledgeBaseEntry;
  index: number;
  onChange: (patch: Partial<KnowledgeBaseEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <section className="card p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="text-sm font-black text-slate-950">Вопрос {index + 1}</p>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
        >
          <Trash2 size={14} />
          Удалить
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="text-sm font-bold text-slate-800">Вопрос</span>
          <input
            type="text"
            value={entry.question}
            onChange={(event) => onChange({ question: event.target.value })}
            placeholder="Например: Как оформить возврат?"
            className="mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold text-slate-800">Категория</span>
          <input
            type="text"
            value={entry.category ?? ""}
            onChange={(event) => onChange({ category: event.target.value })}
            placeholder="CRM, Продажи, Продукт..."
            className="mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold text-slate-800">Тип вложения</span>
          <select
            value={entry.mediaType}
            onChange={(event) => onChange({ mediaType: event.target.value as KnowledgeBaseMediaType })}
            className="mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm"
          >
            <option value="none">Без вложения</option>
            <option value="video">Видео (YouTube)</option>
            <option value="image">Фото (ссылка)</option>
          </select>
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-bold text-slate-800">Ответ</span>
          <textarea
            value={entry.answer}
            onChange={(event) => onChange({ answer: event.target.value })}
            rows={4}
            placeholder="Текст ответа для менеджеров"
            className="mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm"
          />
        </label>
        {entry.mediaType !== "none" ? (
          <label className="block md:col-span-2">
            <span className="text-sm font-bold text-slate-800">
              {entry.mediaType === "video" ? "Ссылка на YouTube" : "Ссылка на изображение"}
            </span>
            <input
              type="url"
              value={entry.mediaUrl ?? ""}
              onChange={(event) => onChange({ mediaUrl: event.target.value, embedUrl: "" })}
              placeholder={
                entry.mediaType === "video"
                  ? "https://www.youtube.com/watch?v=..."
                  : "https://.../photo.jpg"
              }
              className="mt-2 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-sm"
            />
          </label>
        ) : null}
      </div>

      <EntryMedia entry={entry} />
    </section>
  );
}

const KB_SECTIONS: Array<{ id: string; emoji: string; title: string; render: () => React.ReactNode }> = [
  { id: "kb-playbook", emoji: "🏆", title: "Как продавали успешные", render: () => <PlaybooksSection /> },
  { id: "kb-abcde", emoji: "🔤", title: "ABCDE — памятка", render: () => <AbcdeMemoSection /> },
  { id: "kb-live", emoji: "🔗", title: "Боевые ссылки", render: () => <LiveLinksSection /> },
  { id: "kb-sites", emoji: "🌐", title: "Наши сайты", render: () => <SiteLinksSection /> },
  { id: "kb-cities", emoji: "🗺️", title: "Распределение по городам", render: () => <CityRoutingSection /> },
  { id: "kb-chats", emoji: "💬", title: "Кто за что отвечает в чатах", render: () => <ChatWorkAlgorithmSection /> },
  { id: "kb-archive", emoji: "🗞️", title: "Оригиналы и репродукции", render: () => <WhatsappArchiveSection /> },
  { id: "kb-invoice", emoji: "🧾", title: "Счета", render: () => <InvoiceInstructionSection /> },
  { id: "kb-timing", emoji: "⏱️", title: "Сроки", render: () => <ProductionTimingSection /> },
  { id: "kb-delivery", emoji: "🚚", title: "Доставка", render: () => <DeliverySection /> },
  { id: "kb-payment", emoji: "💳", title: "Оплата", render: () => <PaymentMethodsSection /> }
];

export function KnowledgeBase() {
  return (
    <div className="space-y-4">
      <section className="card overflow-hidden p-0">
        <div className="bg-gradient-to-br from-rose-50 via-white to-amber-50 p-5 sm:p-7">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-black uppercase tracking-wide text-rose-700 shadow-sm">
            <span aria-hidden>📚</span> База знаний
          </p>
          <h2 className="mt-3 text-2xl font-black text-slate-950 sm:text-3xl">Всё для работы — в одном месте</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate-600">
            Рабочие сервисы, инструкции, сроки, доставка и оплата. Ответы на частые вопросы — во вкладке
            «Ответы на вопросы».
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {KB_SECTIONS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="flex items-center gap-2.5 rounded-2xl border border-white bg-white/80 px-3 py-2.5 text-[13.5px] font-bold leading-tight text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:text-rose-700"
              >
                <span className="text-xl leading-none" aria-hidden>
                  {item.emoji}
                </span>
                {item.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      {KB_SECTIONS.map((item) => (
        <div key={item.id} id={item.id} className="scroll-mt-6">
          {item.render()}
        </div>
      ))}
    </div>
  );
}

export function KnowledgeFaq() {
  const { isAdmin } = useTrainingUser();
  const [catalog, setCatalog] = useState<KnowledgeBaseCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/training/knowledge-base", { cache: "no-store" });
      const data = (await response.json()) as { catalog?: KnowledgeBaseCatalog; error?: string };
      if (!response.ok || !data.catalog) {
        throw new Error(data.error ?? "Не удалось загрузить базу знаний");
      }
      setCatalog(data.catalog);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Не удалось загрузить базу знаний");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    if (!catalog) return [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return catalog.entries;
    return catalog.entries.filter((entry) =>
      [entry.question, entry.answer, entry.category ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [catalog, query]);

  const updateEntry = (index: number, patch: Partial<KnowledgeBaseEntry>) => {
    setCatalog((current) => {
      if (!current) return current;
      const entries = current.entries.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry
      );
      return { ...current, entries };
    });
  };

  const addEntry = () => {
    setCatalog((current) => {
      if (!current) return current;
      return { ...current, entries: [...current.entries, emptyEntry(current.entries.length + 1)] };
    });
  };

  const removeEntry = (index: number) => {
    setCatalog((current) => {
      if (!current) return current;
      return {
        ...current,
        entries: current.entries
          .filter((_, entryIndex) => entryIndex !== index)
          .map((entry, entryIndex) => ({ ...entry, sortOrder: entryIndex + 1 }))
      };
    });
  };

  const save = async () => {
    if (!catalog) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/training/knowledge-base", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catalog)
      });
      const data = (await response.json()) as { catalog?: KnowledgeBaseCatalog; error?: string };
      if (!response.ok || !data.catalog) {
        throw new Error(data.error ?? "Не удалось сохранить базу знаний");
      }
      setCatalog(data.catalog);
      setMessage("База знаний сохранена.");
      setEditMode(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Не удалось сохранить базу знаний");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card p-8 text-sm text-slate-600">Загрузка базы знаний...</div>;
  }

  if (!catalog) {
    return <div className="card p-8 text-sm text-red-600">{error ?? "Не удалось загрузить базу знаний."}</div>;
  }

  if (isAdmin && editMode) {
    return (
      <div className="space-y-4">
        <section className="card flex flex-wrap items-center justify-between gap-3 p-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">Редактирование базы знаний</h2>
            <p className="mt-1 text-sm text-slate-600">Добавляйте вопросы, ответы и вложения (видео/фото).</p>
          </div>
          <button
            type="button"
            onClick={() => setEditMode(false)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <X size={16} />
            Отмена
          </button>
        </section>

        {catalog.entries.map((entry, index) => (
          <EntryEditor
            key={entry.id}
            entry={entry}
            index={index}
            onChange={(patch) => updateEntry(index, patch)}
            onRemove={() => removeEntry(index)}
          />
        ))}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addEntry}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus size={16} />
            Добавить вопрос
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            <Save size={16} />
            {saving ? "Сохранение..." : "Сохранить"}
          </button>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-black text-slate-950">Ответы на вопросы</h2>
            <p className="mt-1 text-sm text-slate-600">Ответы на частые вопросы: текст, видео и фото.</p>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setEditMode(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-100"
            >
              <Pencil size={16} />
              Редактировать
            </button>
          ) : null}
        </div>

        <div className="relative mt-5">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по вопросам и ответам..."
            className="w-full rounded-xl border border-[var(--line)] py-3 pl-11 pr-4 text-base"
          />
        </div>

        {message ? <p className="mt-3 text-sm text-emerald-700">{message}</p> : null}
      </section>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-600">
          {query.trim() ? "Ничего не найдено. Попробуйте изменить запрос." : "Пока нет ответов на вопросы."}
        </div>
      ) : (
        filtered.map((entry) => <EntryCard key={entry.id} entry={entry} />)
      )}
    </div>
  );
}
