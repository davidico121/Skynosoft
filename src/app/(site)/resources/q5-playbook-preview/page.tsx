import type { Metadata } from "next";
import Image from "next/image";
import { pageMetadata } from "@/lib/seo";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "@/components/ui/Reveal";
import { NewsletterSignupForm } from "@/components/ui/NewsletterSignupForm";
import { Eyebrow, Wrap } from "@/components/ui/page-kit";
import founderAvatar from "../../../../../public/brand/david-owoeye-avatar.jpg";

export const metadata: Metadata = pageMetadata({
  title: "Free Q5 Playbook preview | Skynosoft",
  description:
    "Get the free preview of the Q5 Playbook, and join The Skyletter for weekly email and conversion playbooks for DTC brands.",
  path: "/resources/q5-playbook-preview",
});

const inside = [
  "The leak check: 20 checks to see where your buyers slip away after the sale",
  "The first email to send your Black Friday buyers this week, written out",
  "Your December plan, week by week",
  "The AI prompt that makes every email sound like your brand",
];

export default function Q5PreviewPage() {
  return (
    <section>
      <Wrap className="pb-24 pt-16">
        <div className="grid items-start gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Reveal className="lg:sticky lg:top-32">
            <Eyebrow>FREE PREVIEW</Eyebrow>
            <h1 className="mt-6 bg-linear-to-r from-[#000000] to-[#666666] bg-clip-text font-heading text-4xl font-bold text-balance text-transparent md:text-5xl">
              Your Black Friday buyers are about to go quiet. Here&apos;s how to keep them.
            </h1>
            <p className="mt-6 max-w-[680px] font-body text-lg text-foreground-muted text-pretty">
              Get the free preview of the Q5 Playbook, and join The Skyletter for weekly email and
              conversion playbooks for DTC brands.
            </p>
            <ul className="mt-8 flex flex-col gap-3">
              {inside.map((line) => (
                <li key={line} className="flex items-start gap-3 font-body text-base text-foreground">
                  <CheckCircle
                    size={24}
                    weight="duotone"
                    aria-hidden
                    className="mt-0.5 shrink-0 text-primary-soft"
                  />
                  <span className="text-pretty">{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex items-start gap-4">
              <Image
                src={founderAvatar}
                alt="David Owoeye"
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-full object-cover"
              />
              <p className="font-body text-base text-foreground-muted text-pretty">
                I&apos;m David Owoeye, a DTC Shopify CRO and Klaviyo retention specialist. For Canbat,
                one email made $50K, and email drove $193K that month. On Medgear&apos;s website,
                conversions went up 2.2X.
              </p>
            </div>
          </Reveal>

          <Reveal className="rounded-3xl border border-border-hairline bg-white p-8 md:p-10">
            <h2 className="font-heading text-2xl font-bold text-foreground">Get the free preview</h2>
            <NewsletterSignupForm
              collectProfile
              list="q5-preview"
              buttonLabel="Send me the preview"
              buttonBusyLabel="Sending…"
              note="You'll get the preview right after you confirm your email, then The Skyletter once a week. Unsubscribe whenever you like."
              successMessage="Check your inbox and confirm your email. The preview arrives right after."
              className="mt-8"
            />
          </Reveal>
        </div>
      </Wrap>
    </section>
  );
}
