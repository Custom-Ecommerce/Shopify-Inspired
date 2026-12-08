import { PageHeader } from "@/components/marketing/layout/page-header";
import { ContactForm } from "@/components/marketing/contact/contact-form";
import { BRAND } from "@/lib/brand";
import type { SiteView } from "@/lib/site-content-chain";
import { contactModel } from "@/lib/site-view";

/**
 * The Contact page: the words come from the "Support and contact" section, the WhatsApp number, email and support hours from the "Site settings". A detail that is
 * not set is not shown (no empty label, no dead link). The form is the page's own and is always there.
 */
export function ContactBody({ site }: { site: SiteView }) {
  const contact = contactModel(site, BRAND.name);
  const hasDetails = contact.whatsapp !== "" || contact.email !== "" || contact.hours !== "";
  return (
    <>
      <PageHeader title={contact.title || "Contact"} lead={contact.lead || undefined} />
      <div className="mx-auto w-full max-w-2xl px-4 pb-(--section-y) sm:px-6 lg:px-8">
        {hasDetails ? (
          <dl data-testid="contact-details" className="mb-8 grid grid-cols-1 gap-4 rounded-lg border border-border bg-surface-1 p-6 text-sm sm:grid-cols-2">
            {contact.whatsapp ? (
              <div>
                <dt className="font-medium text-foreground">WhatsApp</dt>
                <dd className="mt-1">
                  <a href={`https://wa.me/${contact.whatsapp}`} className="text-muted-foreground underline decoration-border-strong underline-offset-4 hover:text-foreground">
                    +{contact.whatsapp}
                  </a>
                </dd>
              </div>
            ) : null}
            {contact.email ? (
              <div>
                <dt className="font-medium text-foreground">Email</dt>
                <dd className="mt-1">
                  <a href={`mailto:${contact.email}`} className="text-muted-foreground underline decoration-border-strong underline-offset-4 hover:text-foreground">
                    {contact.email}
                  </a>
                </dd>
              </div>
            ) : null}
            {contact.hours ? (
              <div>
                <dt className="font-medium text-foreground">Support hours</dt>
                <dd className="mt-1 text-muted-foreground">{contact.hours}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        <ContactForm />
      </div>
    </>
  );
}
