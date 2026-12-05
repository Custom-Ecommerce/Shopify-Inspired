"use client";

import { Check, Clock, Mail, MapPin, MessageCircle, Newspaper, Phone, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CONTACT_LIMITS, emptyContactForm, renderContentTree, storePaths, type ArticleCardVM, type ArticlePageProps, type BlogPageProps, type ContentClasses, type ContentPageProps, whatsappHref } from "@markaz/storefront-data";
import { useContactForm } from "@markaz/storefront-data/client";
import { Breadcrumbs, ContinueShopping, Notice, PageHead } from "../components/states";
import { useMilli } from "../components/store-context";
import { VisitBand } from "../components/visit-band";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { CheckboxMark, Field, FieldError } from "../ui/field";

const PROSE: ContentClasses = {
  h2: "pt-6 text-h2",
  h3: "pt-3 font-sans text-h3 font-bold",
  h4: "text-h4",
  paragraph: "",
  ul: "list-disc ps-5 marker:text-muted-foreground",
  ol: "list-decimal ps-5 marker:text-muted-foreground",
  link: "underline underline-offset-4",
  image: "h-auto w-full",
};
/* A comfortable reading measure, a little larger than interface text. */
const READING = "flex flex-col gap-4 text-[1.0625rem] leading-[1.75] text-subtle [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground";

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
      <div role="status" className="flex flex-col items-center gap-4 rounded-panel bg-surface p-8 text-center animate-rise">
        <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-full bg-success text-success-foreground">
          <Check className="size-7" strokeWidth={2.5} />
        </span>
        <p className="font-heading text-h3">Your message was sent. The store will answer you soon.</p>
        <Button variant="outline" onClick={contact.reset}>
          Send another
        </Button>
      </div>
    );
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 rounded-panel border border-border p-5 md:p-6">
      <h2 className="font-sans text-h4">Send a message</h2>
      {contact.message ? (
        <div role="alert" className="rounded-field border border-destructive p-3">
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
  const { store } = useMilli();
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
    <ul className="flex flex-col gap-1 self-start rounded-panel bg-surface p-3">
      {rows.map(({ label, value, href, Icon }) => {
        const body = (
          <>
            <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />
            <span className="flex min-w-0 flex-col">
              <span className="text-caption text-muted-foreground">{label}</span>
              <span dir="auto" className="text-small font-bold break-words">
                {value}
              </span>
            </span>
          </>
        );
        return (
          <li key={label}>
            {href ? (
              <a href={href} className="flex min-h-14 items-center gap-4 rounded-soft px-3 hover:bg-accent">
                {body}
              </a>
            ) : (
              <span className="flex min-h-14 items-center gap-4 px-3">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ContentPage({ title, body, content, slug, imageUrl }: ContentPageProps) {
  const { store } = useMilli();
  const isContact = slug === "contact";
  const text = content && content.length > 0 ? renderContentTree(content, PROSE) : body ? <p className="break-words whitespace-pre-line">{body}</p> : null;
  // S11-B9d2: the seller's own About picture, on the About page made from their settings.
  const picture = imageUrl ? <img src={imageUrl} alt="" width={1200} height={800} className="mb-8 aspect-[3/2] w-full rounded-panel object-cover" /> : null;
  return (
    <>
    <div className={cn("mx-auto w-full px-4", isContact ? "max-w-5xl" : "max-w-prose", slug !== "about" && "m-tail")}>
      <PageHead title={title} crumbs={[{ label: title }]} />
      {picture}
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
      <div className="m-tail">
        <VisitBand store={store} />
      </div>
    ) : null}
    </>
  );
}

function ArticleEntry({ article, lead }: { article: ArticleCardVM; lead: boolean }) {
  return (
    <article className={cn("group relative min-w-0", lead ? "lg:col-span-2" : "", lead && article.coverUrl ? "flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10" : "flex flex-col gap-3")}>
      {article.coverUrl ? (
        <div className={cn("overflow-hidden bg-media", lead && "lg:basis-3/5")}>
          <img src={article.coverUrl} alt="" loading={lead ? "eager" : "lazy"} width={1200} height={750} className="aspect-[8/5] size-full object-cover transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.03]" />
        </div>
      ) : null}
      <div className={cn("flex min-w-0 flex-col items-start gap-2", !article.coverUrl && "border-t border-foreground pt-5", lead && article.coverUrl && "lg:basis-2/5")}>
        {article.dateLabel ? (
          <time dateTime={article.dateIso ?? undefined} className="text-small text-muted-foreground">
            {article.dateLabel}
          </time>
        ) : null}
        <h2 dir="auto" className={cn("w-full", lead ? "text-h1" : "text-h2")}>
          {/* The whole entry is the link; its name is the title. */}
          <Link href={article.href} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">
            {article.title}
          </Link>
        </h2>
        {article.excerpt ? (
          <p dir="auto" className="line-clamp-3 w-full max-w-2xl text-subtle">
            {article.excerpt}
          </p>
        ) : null}
        <span aria-hidden className="inline-flex min-h-11 items-center text-small font-bold underline underline-offset-4">
          Read the story
        </span>
      </div>
    </article>
  );
}

export function BlogPage({ articles, page, totalPages }: BlogPageProps) {
  const { store } = useMilli();
  const enabled = store?.themeConfig?.showBlog !== false;
  const pageHref = (number: number) => (number <= 1 ? storePaths.blog : storePaths.blog + "?page=" + number);
  return (
    <div className="m-wrap m-tail">
      <PageHead title="Journal" crumbs={[{ label: "Journal" }]} />
      {!enabled || articles.length === 0 ? (
        <Notice icon={Newspaper} title="No posts yet" action={<ContinueShopping label="See all products" />}>
          Stories from the store will appear here.
        </Notice>
      ) : (
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
          {articles.map((article, index) => (
            <ArticleEntry key={article.id} article={article} lead={page === 1 && index === 0} />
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
                <Link href={pageHref(number)} aria-label={"Page " + number} aria-current={number === page ? "page" : undefined} className="inline-flex size-11 items-center justify-center rounded-full text-small font-bold tabular-nums hover:bg-accent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">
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
    <article className="m-tail">
      <header className="mx-auto w-full max-w-prose px-4 pt-2 pb-8">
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
      {article.coverUrl ? <img src={article.coverUrl} alt="" width={1600} height={900} className="mb-8 max-h-[32rem] w-full object-cover" /> : null}
      <div className="mx-auto w-full max-w-prose px-4">
        <div dir="auto" className={cn(READING, "border-t border-border pt-8")}>
          {renderContentTree(article.content, PROSE)}
        </div>
        {article.tags.length > 0 ? (
          <ul aria-label="Tags" className="flex flex-wrap gap-2 pt-10">
            {article.tags.map((tag) => (
              <li key={tag} dir="auto" className="rounded-full bg-secondary px-3 py-1 text-caption font-semibold text-secondary-foreground">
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
