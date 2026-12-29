import type { Metadata } from "next";
import { IconClock } from "@easy-edu/icons";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ChannelIcon } from "@/components/sections/channel-icon";
import { ContactForm } from "@/components/sections/contact-form";
import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { Navbar } from "@/components/sections/navbar";
import { Reveal } from "@/components/ui/reveal";
import { type Locale, routing } from "@/i18n/routing";
import { getSupportChannels, pick } from "@/lib/site-api";
import { channelHref, channelText, isCardKind, opensNewTab } from "@/lib/support-channels";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/contact`,
      languages: Object.fromEntries(routing.locales.map((option) => [option, `/${option}/contact`])),
    },
  };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("contact");
  const channels = await getSupportChannels();
  const cards = channels.filter(isCardKind);
  const links = channels.filter((channel) => !isCardKind(channel));

  const label = (channel: (typeof channels)[number]) => (channel.label ? pick(channel.label, locale) : t(`kind.${channel.kind}`));

  return (
    <>
      <Navbar locale={locale} page="contact" />
      <main>
        <section className="sec ct-hero" id="top">
          <div className="wrap sec-head-center">
            <span className="eyebrow">{t("eyebrow")}</span>
            <h1 className="h2">{t.rich("title", { brand: (chunks) => <span className="hl">{chunks}</span> })}</h1>
            <p className="lead">{t("lead")}</p>
          </div>

          {cards.length > 0 && (
            <ul className="wrap ct-cards rv">
              {cards.map((channel) => (
                <li key={channel.id}>
                  <a className="ct-card" href={channelHref(channel)} {...(opensNewTab(channel) ? { target: "_blank", rel: "noopener" } : {})}>
                    <ChannelIcon kind={channel.kind} className="ct-card-icon" />
                    <span className="ct-card-text">
                      <span className="ct-card-label">{label(channel)}</span>
                      <span className="ct-card-value" dir={channel.kind === "address" ? undefined : "ltr"}>
                        {channelText(channel, locale)}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="sec ct-sec" id="contact-form">
          <div className="wrap ct-grid">
            <div className="ct-intro rv rv-s">
              <span className="ct-badge">{t("form.badge")}</span>
              <h2 className="h2">{t.rich("form.title", { brand: (chunks) => <span className="hl">{chunks}</span> })}</h2>
              <p className="lead">{t("form.lead")}</p>
              <p className="ct-eta">
                <IconClock className="i" aria-hidden="true" />
                {t("form.eta")}
              </p>
              {links.length > 0 && (
                <div className="ct-social">
                  <span>{t("follow")}</span>
                  <ul>
                    {links.map((channel) => (
                      <li key={channel.id}>
                        <a href={channelHref(channel)} target="_blank" rel="noopener" aria-label={label(channel)} title={label(channel)}>
                          <ChannelIcon kind={channel.kind} className="ct-social-icon" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="ct-panel rv rv-e">
              <ContactForm
                locale={locale}
                labels={{
                  name: t("form.name"),
                  email: t("form.email"),
                  phone: t("form.phone"),
                  phonePrefix: t("form.phonePrefix"),
                  phoneHint: t("form.phoneHint"),
                  message: t("form.message"),
                  messageHint: t("form.messageHint"),
                  required: t("form.required"),
                  submit: t("form.submit"),
                  sending: t("form.sending"),
                  successTitle: t("form.successTitle"),
                  successText: t("form.successText"),
                  again: t("form.again"),
                  failed: t("form.failed"),
                  invalidPhone: t("form.invalidPhone"),
                  invalidEmail: t("form.invalidEmail"),
                }}
              />
            </div>
          </div>
        </section>

        <FinalCta />
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
