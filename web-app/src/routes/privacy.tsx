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

export function PrivacyPage() {
  const { t } = useTranslation()

  const s1Items = t("privacy.s1.items", { returnObjects: true }) as string[]
  const s2Items = t("privacy.s2.items", { returnObjects: true }) as string[]
  const s4Items = t("privacy.s4.items", { returnObjects: true }) as string[]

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
          {t("privacy.title")}
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("privacy.lastUpdated")}
        </p>

        <Section title={t("privacy.s1.title")}>
          <p>{t("privacy.s1.intro")}</p>
          <BulletList items={s1Items} />
        </Section>

        <Section title={t("privacy.s2.title")}>
          <p>{t("privacy.s2.intro")}</p>
          <BulletList items={s2Items} />
          <p>{t("privacy.s2.outro")}</p>
        </Section>

        <Section title={t("privacy.s3.title")}>
          <p>{t("privacy.s3.p1")}</p>
          <p>{t("privacy.s3.p2")}</p>
        </Section>

        <Section title={t("privacy.s4.title")}>
          <p>{t("privacy.s4.intro")}</p>
          <BulletList items={s4Items} />
          <p>{t("privacy.s4.outro")}</p>
        </Section>

        <Section title={t("privacy.s5.title")}>
          <p>{t("privacy.s5.p1")}</p>
        </Section>

        <Section title={t("privacy.s6.title")}>
          <p>{t("privacy.s6.p1")}</p>
        </Section>

        <Section title={t("privacy.s7.title")}>
          <p>{t("privacy.s7.p1")}</p>
        </Section>

        <Section title={t("privacy.s8.title")}>
          <p>{t("privacy.s8.p1")}</p>
        </Section>

        <Section title={t("privacy.s9.title")}>
          <p>
            <Trans i18nKey="privacy.s9.p1" />
          </p>
        </Section>

        <Section title={t("privacy.s10.title")}>
          <p>
            {t("privacy.s10.prefix")}{" "}
            <a
              href="https://discord.gg/rennii"
              className="text-foreground underline underline-offset-4 hover:no-underline"
            >
              discord.gg/rennii
            </a>
            {t("privacy.s10.suffix")}
          </p>
        </Section>
      </main>
    </div>
  )
}

export default PrivacyPage