import { Link } from "react-router-dom"
import { Trans, useTranslation } from "react-i18next"

import { LanguageSwitcher } from "@/components/language-switcher"

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  )
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="ml-5 list-disc space-y-1">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

export function TermsPage() {
  const { t } = useTranslation()

  const s3Items = t("terms.s3.items", { returnObjects: true }) as string[]
  const s6Items = t("terms.s6.items", { returnObjects: true }) as string[]
  const s10Items = t("terms.s10.items", { returnObjects: true }) as string[]

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="relative z-10 flex w-full items-center justify-between px-6 py-5 md:px-10">
        <Link
          to="/"
          className="group/brand flex select-none items-center gap-2"
        >
          <span className="relative inline-flex size-7 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-white/15 blur-md opacity-0 transition-opacity duration-300 group-hover/brand:opacity-100 group-hover/brand:animate-pulse [animation-duration:2.4s]"
            />
            <img
              src="/meilys.svg"
              alt=""
              className="relative size-7 object-contain group-hover/brand:animate-spin group-hover/brand:[animation-duration:3s]"
            />
          </span>
          <span className="font-mono text-base font-semibold tracking-wide">
            {t("common.brand")}
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <Link
            to="/"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("common.backHome")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-8 md:px-10 md:pt-16">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {t("common.legal")}
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
          {t("terms.title")}
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("terms.lastUpdated")}
        </p>

        <Section title={t("terms.s1.title")}>
          <p>{t("terms.s1.p1")}</p>
        </Section>

        <Section title={t("terms.s2.title")}>
          <p>{t("terms.s2.p1")}</p>
          <p>{t("terms.s2.p2")}</p>
        </Section>

        <Section title={t("terms.s3.title")}>
          <p>
            <strong className="font-semibold text-foreground">
              {t("terms.s3.p1_strong")}
            </strong>
          </p>
          <p>{t("terms.s3.p2")}</p>
          <BulletList items={s3Items} />
          <p>{t("terms.s3.outro")}</p>
        </Section>

        <Section title={t("terms.s4.title")}>
          <p>{t("terms.s4.p1")}</p>
          <p>{t("terms.s4.p2")}</p>
        </Section>

        <Section title={t("terms.s5.title")}>
          <p>{t("terms.s5.p1")}</p>
          <p>{t("terms.s5.p2")}</p>
        </Section>

        <Section title={t("terms.s6.title")}>
          <p>{t("terms.s6.intro")}</p>
          <BulletList items={s6Items} />
        </Section>

        <Section title={t("terms.s7.title")}>
          <p>{t("terms.s7.p1")}</p>
        </Section>

        <Section title={t("terms.s8.title")}>
          <p>{t("terms.s8.p1")}</p>
        </Section>

        <Section title={t("terms.s9.title")}>
          <p>
            <Trans i18nKey="terms.s9.p1" />
          </p>
          <p>
            <strong className="font-semibold text-foreground">
              {t("terms.s9.p2_strong")}
            </strong>
          </p>
        </Section>

        <Section title={t("terms.s10.title")}>
          <p>
            {t("terms.s10.p1_prefix")}{" "}
            <strong className="font-semibold text-foreground">
              {t("terms.s10.p1_strong")}
            </strong>
            {" "}
            {t("terms.s10.p1_suffix")}
          </p>
          <BulletList items={s10Items} />
          <p>{t("terms.s10.outro")}</p>
        </Section>

        <Section title={t("terms.s11.title")}>
          <p>{t("terms.s11.p1")}</p>
        </Section>

        <Section title={t("terms.s12.title")}>
          <p>
            {t("terms.s12.prefix")}{" "}
            <a
              href="https://discord.gg/rennii"
              className="text-foreground underline underline-offset-4 hover:no-underline"
            >
              discord.gg/rennii
            </a>
            {t("terms.s12.suffix")}
          </p>
        </Section>
      </main>
    </div>
  )
}

export default TermsPage