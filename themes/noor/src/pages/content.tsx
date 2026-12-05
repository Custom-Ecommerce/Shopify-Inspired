"use client";

import { Check, Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CONTACT_LIMITS, emptyContactForm, renderContentTree, storePaths, type ArticleCardVM, type ArticlePageProps, type BlogPageProps, type ContentClasses, type ContentPageProps, whatsappHref } from "@markaz/storefront-data";
import { useContactForm } from "@markaz/storefront-data/client";
import { Breadcrumbs, ContinueShopping, Notice, PageHead } from "../components/states";
import { useNoor } from "../components/store-context";
import { VisitCard } from "../components/home/sections";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { CheckboxMark, Field, FieldError } from "../ui/field";

const PROSE: ContentClasses = {
  h2: "pt-6 text-h2",
  h3: "pt-3 text-h3",
  h4: "text-h4",
  paragraph: "",
  ul: "list-disc ps-5 marker:text-muted-foreground",
  ol: "list-decimal ps-5 marker:text-muted-foreground",
  link: "underline underline-offset-4",
  image: "h-auto w-full",
};
/* A comfortable reading measure, a little larger than interface text. */
const READING = "flex flex-col gap-4 text-reading text-subtle [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground";

function ContactForm() {
  const contact = useContactForm();
  const [values, setValues] = useState(emptyContactForm);
  const set = (key: "name" | "email" | "phone" | "message" | "website") => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await contact.submit(values)) setValues(emptyContactForm());
  };

  if (contact.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-5 bg-surface p-8 text-center animate-fade">
        <Check aria-hidden className="size-6 text-success" />
        <p className="font-heading text-h3">Your message was sent. The store will answer you soon.</p>
        <Button variant="outline" onClick={contact.reset}>
          Send another
        </Button>
      </div>
    );
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 border border-border p-5 md:p-8">
      <h2 className="text-h3">Send a message</h2>
      {contact.message ? (
        <div role="alert" className="border border-destructive p-3">
          <FieldError>{contact.message}</FieldError>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" autoComplete="name" value={values.name} error={contact.errors.name} onChange={set("name")} />
        <Field label="Email" type="email" autoComplete="email" value={values.email} error={contact.errors.email} onChange={set("email")} />
      </div>
      <Field label="Phone" type="tel" inputMode="tel" autoComplete="tel" value={values.phone} error={contact.errors.phone} onChange={set("phone")} />
      <Field label="Message" multiline rows={6} maxLength={CONTACT_LIMITS.message} value={values.message} error={contact.errors.message} onChange={set("message")} />
      {/* A person never sees this box: only a script fills it. */}
      <input type="text" name="website" value={values.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
        <CheckboxMark checked={values.consent} onChange={(event) => setValues((current) => ({ ...current, consent: event.target.checked }))} aria-invalid={contact.errors.consent ? true : undefined} />
        <span>The store may contact me about this message.</span>
      </label>
      {contact.errors.consent ? <FieldError>{contact.errors.consent}</FieldError> : null}
      <Button type="submit" loading={contact.status === "sending"} className="self-start max-md:w-full">
        {contact.status === "sending" ? "Sending" : "Send message"}
      </Button>
    </form>
  );
}

/** The store's own ways to be reached, beside the form. */
function ContactDetails() {
  const { store } = useNoor();
  const contact = store?.contact;
  const rows: Array<{ label: string; value: string; href?: string; Icon: LucideIcon }> = [
    ...(contact?.whatsapp ? [{ label: "WhatsApp", value: contact.whatsapp, href: whatsappHref(contact.whatsapp), Icon: MessageCircle }] : []),
    ...(contact?.phone ? [{ label: "Phone", value: contact.phone, href: "tel:" + contact.phone.replace(/\s/g, ""), Icon: Phone }] : []),
    ...(contact?.email ? [{ label: "Email", value: contact.email, href: "mailto:" + contact.email, Icon: Mail }] : []),
    ...(contact?.address ? [{ label: "Address", value: contact.address + (contact.city ? ", " + contact.city : ""), Icon: MapPin }] : []),
    ...(store?.openingHours ? [{ label: "Opening hours", value: store.openingHours, Icon: Clock }] : []),
  ];
  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col self-start border-t border-border">
      {rows.map(({ label, value, href, Icon }) => {
        const body = (
          <>
            <Icon aria-hidden className="size-5 shrink-0" />
            <span className="flex min-w-0 flex-col">
              <span className="text-caption text-muted-foreground">{label}</span>
              <span dir="auto" className="text-small break-words">
                {value}
              </span>
            </span>
          </>
        );
        return (
          <li key={label} className="border-b border-border">
            {href ? (
              <a href={href} className="flex min-h-14 items-center gap-4 px-1 hover:bg-accent">
                {body}
              </a>
            ) : (
              <span className="flex min-h-14 items-center gap-4 px-1">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ContentPage({ title, body, content, slug, imageUrl }: ContentPageProps) {
  const { store } = useNoor();
  const isContact = slug === "contact";
  // The contact page opens with the store's own banner, when it has one.
  const banner = isContact ? store?.bannerUrl : null;
  const text = content && content.length > 0 ? renderContentTree(content, PROSE) : body ? <p className="break-words whitespace-pre-line">{body}</p> : null;
  // S11-B9d2: the seller's own About picture, on the About page made from their settings.
  const picture = imageUrl ? <img src={imageUrl} alt="" width={1200} height={800} className="mb-10 aspect-[3/2] w-full object-cover" /> : null;
  return (
    <>
    <div className={cn("mx-auto w-full px-5", isContact ? "max-w-5xl" : "max-w-prose", slug !== "about" && "n-tail")}>
      <PageHead title={title} crumbs={[{ label: title }]} />
      {picture}
      {banner ? <img src={banner} alt="" width={1200} height={480} className="mb-10 aspect-[5/2] w-full object-cover" /> : null}
      {isContact ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col gap-5">
            <div dir="auto" className={READING}>
              {text}
            </div>
            <ContactDetails />
          </div>
          <ContactForm />
        </div>
      ) : (
        <div dir="auto" className={READING}>
          {text}
        </div>
      )}
    </div>
    {slug === "about" ? (
      <div className="n-tail">
        <VisitCard store={store} picture={null} />
      </div>
    ) : null}
    </>
  );
}

/**
 * A journal entry, centred. The newest on the first page is set large: picture on one half, words on the other. A post without a cover shows its title on a
 * quiet ground, in the same proportions, never an empty picture box.
 */
function ArticleEntry({ article, eager, lead = false }: { article: ArticleCardVM; eager: boolean; lead?: boolean }) {
  return (
    <article className={cn("group relative flex min-w-0 flex-col items-center gap-3 text-center", lead && "md:col-span-3 md:grid md:grid-cols-2 md:gap-10")}>
      {article.coverUrl ? (
        <span className="block w-full overflow-hidden bg-media">
          <img src={article.coverUrl} alt="" loading={eager ? "eager" : "lazy"} width={800} height={533} className="aspect-[3/2] w-full object-cover transition-transform duration-(--duration-picture) ease-out-soft group-hover:scale-[1.03]" />
        </span>
      ) : (
        <span aria-hidden className="flex aspect-[3/2] w-full items-center justify-center bg-surface p-6">
          <span dir="auto" className="line-clamp-3 font-heading text-h3">
            {article.title}
          </span>
        </span>
      )}
      <div className="flex min-w-0 flex-col items-center gap-3">
        {article.dateLabel ? (
          <time dateTime={article.dateIso ?? undefined} className="text-caption text-muted-foreground">
            {article.dateLabel}
          </time>
        ) : null}
        <h2 dir="auto" className={lead ? "text-h2" : "text-h3"}>
          {/* The whole card is the link; its name is the title. */}
          <Link href={article.href} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">
            {article.title}
          </Link>
        </h2>
        {article.excerpt ? (
          <p dir="auto" className="line-clamp-3 max-w-sm text-small text-subtle">
            {article.excerpt}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function BlogPage({ articles, page, totalPages }: BlogPageProps) {
  const { store } = useNoor();
  const enabled = store?.themeConfig?.showBlog !== false;
  const pageHref = (number: number) => (number <= 1 ? storePaths.blog : storePaths.blog + "?page=" + number);
  return (
    <div className="n-wrap n-tail">
      <PageHead title="Journal" crumbs={[{ label: "Journal" }]} />
      {!enabled || articles.length === 0 ? (
        <Notice title="No posts yet" action={<ContinueShopping label="See all products" />}>
          Stories from the store will appear here.
        </Notice>
      ) : (
        <div className="grid gap-x-3 gap-y-12 md:grid-cols-3 md:items-start xl:gap-x-6">
          {articles.map((article, index) => (
            <ArticleEntry key={article.id} article={article} eager={index < 3} lead={page <= 1 && index === 0} />
          ))}
        </div>
      )}
      {totalPages > 1 ? (
        <nav aria-label="Blog pages" className="flex items-center justify-center gap-3 pt-12">
          {page > 1 ? (
            <Button asChild variant="outline" size="md">
              <Link href={pageHref(page - 1)}>Newer</Link>
            </Button>
          ) : null}
          <ul className="flex gap-1">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
              <li key={number}>
                <Link href={pageHref(number)} aria-label={"Page " + number} aria-current={number === page ? "page" : undefined} className="inline-flex size-11 items-center justify-center border-b border-transparent text-small tabular-nums hover:border-input aria-[current=page]:border-foreground">
                  {number}
                </Link>
              </li>
            ))}
          </ul>
          {page < totalPages ? (
            <Button asChild variant="outline" size="md">
              <Link href={pageHref(page + 1)}>Older</Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

export function ArticlePage({ article }: ArticlePageProps) {
  return (
    <article className="n-tail">
      {article.coverUrl ? (
        // The cover is held to a width an ordinary photo can fill without being stretched.
        <div className="mx-auto w-full max-w-5xl md:px-8 md:pt-8">
          <img src={article.coverUrl} alt="" width={1024} height={683} className="aspect-[3/2] w-full bg-media object-cover" />
        </div>
      ) : null}
      <header className="mx-auto w-full max-w-prose px-5 pt-6 pb-8 text-center [&_ol]:justify-center [&_li:last-child]:flex-none">
        <Breadcrumbs items={[{ label: "Journal", href: storePaths.blog }, { label: article.title }]} />
        {article.dateLabel ? (
          <p className="pt-6 text-small text-muted-foreground">
            <time dateTime={article.dateIso ?? undefined}>{article.dateLabel}</time>
          </p>
        ) : null}
        <h1 dir="auto" className="pt-2 text-h1">
          {article.title}
        </h1>
      </header>
      <div className="mx-auto w-full max-w-prose px-5">
        <div dir="auto" className={cn(READING, "border-t border-border pt-8")}>
          {renderContentTree(article.content, PROSE)}
        </div>
        {article.tags.length > 0 ? (
          <ul aria-label="Tags" className="flex flex-wrap gap-2 pt-10">
            {article.tags.map((tag) => (
              <li key={tag} dir="auto" className="border border-border px-3 py-1 text-caption">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="pt-8">
          <Button asChild variant="outline" size="md">
            <Link href={storePaths.blog}>Back to the journal</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
