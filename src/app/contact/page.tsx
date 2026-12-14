import { metaFor } from "@/components/article";
import { Breadcrumbs, Faqs, JsonLd, LocationCards } from "@/components/blocks";
import { ContactForm } from "@/components/contact-form";
import { Clock, Phone } from "@/components/icons";
import { getPage } from "@/lib/content";
import { EMAIL, HOURS_SHORT, PHONE } from "@/lib/site";

const page = getPage("/contact/");
export const metadata = metaFor(page);

export default function Contact() {
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="container-x grid gap-10 py-12 sm:py-16 lg:grid-cols-2">
        <div>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
          <h1 className="h-display">{page.h1}</h1>
          <p className="mt-4 text-[18px] text-ink-2">{page.intro[0]}</p>
          <div className="mt-8 space-y-3 text-[17px]">
            <a href={PHONE.href} className="flex items-center gap-3 font-bold"><Phone className="h-5 w-5" /> Call or text {PHONE.label}</a>
            <a href={`mailto:${EMAIL}`} className="block pl-8 text-ink-2">{EMAIL}</a>
            <p className="flex items-center gap-3 text-ink-2"><Clock className="h-5 w-5" /> {HOURS_SHORT}</p>
          </div>
        </div>
        <ContactForm />
      </section>
      <LocationCards heading={false} />
      <Faqs items={page.faqs} />
    </>
  );
}
