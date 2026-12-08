import { PageHeader } from "@/components/marketing/layout/page-header";
import { ContactForm } from "@/components/marketing/contact/contact-form";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import { Container } from "@/components/shared/container";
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
      <Container className={"grid grid-cols-1 items-start gap-8 pb-(--mk-section)" + (hasDetails ? " lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16" : "")}>
        <div className="w-full max-w-2xl min-w-0">
          <ContactForm />
        </div>
        {hasDetails ? (
          <dl data-testid="contact-details" className="flex min-w-0 flex-col divide-y divide-border border-y border-border">
            {contact.whatsapp ? (
              <div className="py-4">
                <dt className="text-base font-semibold text-foreground">WhatsApp</dt>
                <dd>
                  <a href={`https://wa.me/${contact.whatsapp}`} className={TEXT_LINK}>
                    +{contact.whatsapp}
                  </a>
                </dd>
              </div>
            ) : null}
            {contact.email ? (
              <div className="py-4">
                <dt className="text-base font-semibold text-foreground">Email</dt>
                <dd>
                  <a href={`mailto:${contact.email}`} className={TEXT_LINK + " [overflow-wrap:anywhere]"}>
                    {contact.email}
                  </a>
                </dd>
              </div>
            ) : null}
            {contact.hours ? (
              <div className="py-4">
                <dt className="text-base font-semibold text-foreground">Support hours</dt>
                <dd className="mt-1 text-base text-muted-foreground">{contact.hours}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </Container>
    </>
  );
}
