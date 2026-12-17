"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { secondaryButtonClass, Icon } from "./hr-ui";
import type { User } from "@/lib/hr-api";

export function DashboardSidebar() {
  const locale = useLocale();
  const t = useTranslations("Hr");

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-slate-950 px-4 py-6 text-slate-300 lg:flex">
      <a className="flex items-center gap-3 px-3" href={`/${locale}`}>
        <span className="grid size-10 place-items-center rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-lg shadow-emerald-950/30">
          R
        </span>
        <span className="grid gap-0.5">
          <strong className="text-xs tracking-[0.08em] text-white">Rumi go</strong>
          <small className="text-xs text-slate-400">{t("peopleOperations")}</small>
        </span>
      </a>
      <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        {t("workspace")}
      </p>
      <nav className="grid gap-1" aria-label={t("primaryNavigation")}>
        <a
          href="#overview"
          className="flex items-center gap-3 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-300"
        >
          <Icon name="overview" />
          {t("overview")}
        </a>
        <a
          href="#departments"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-900 hover:text-white"
        >
          <Icon name="department" />
          {t("departments")}
        </a>
        <a
          href="#staff"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-900 hover:text-white"
        >
          <Icon name="staff" />
          {t("staffDirectory")}
        </a>
      </nav>
      <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <span className="mb-3 grid size-8 place-items-center rounded-lg bg-emerald-500/10 text-emerald-300">
          <Icon name="overview" />
        </span>
        <p className="text-xs font-semibold text-white">{t("dashboardLabel")}</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-400">
          {t("peopleOperations")}
        </p>
      </div>
    </aside>
  );
}

export function DashboardHeader({
  user,
  onChangePassword,
  onSignOut,
}: {
  user: User;
  onChangePassword: () => void;
  onSignOut: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations("Hr");

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
        <a className="flex items-center gap-2.5" href={`/${locale}`}>
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 font-bold text-white">
            R
          </span>
          <span className="text-xs font-bold tracking-[0.08em] dark:text-white">
            Rumi go
          </span>
        </a>
        <nav
          className="flex max-w-[65vw] items-center gap-1 overflow-x-auto"
          aria-label={t("primaryNavigation")}
        >
          <a
            className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            href="#overview"
          >
            {t("overview")}
          </a>
          <a
            className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            href="#departments"
          >
            {t("departments")}
          </a>
          <a
            className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            href="#staff"
          >
            {t("staffDirectory")}
          </a>
        </nav>
      </div>

      <header className="sticky top-[60px] z-20 border-b border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 sm:px-6 lg:top-0 lg:px-8">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
              {t("workspace")}
            </p>
            <h1 className="mt-1 truncate text-xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
              {t("title")}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <nav
              className="flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
              aria-label={t("language")}
            >
              <Link
                href="/"
                locale="en"
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  locale === "en"
                    ? "bg-white text-emerald-800 shadow-sm dark:bg-slate-700 dark:text-emerald-300"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
                aria-current={locale === "en" ? "page" : undefined}
              >
                EN
              </Link>
              <Link
                href="/"
                locale="fr"
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  locale === "fr"
                    ? "bg-white text-emerald-800 shadow-sm dark:bg-slate-700 dark:text-emerald-300"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
                aria-current={locale === "fr" ? "page" : undefined}
              >
                FR
              </Link>
            </nav>
            <ThemeToggle />
            <span
              className="grid size-9 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
              aria-hidden="true"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-36 truncate text-sm font-medium text-slate-700 dark:text-slate-200 sm:block">
              {user.name}
            </span>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={onChangePassword}
              aria-label={t("changePassword")}
              title={t("changePassword")}
            >
              <Icon name="key" />
              <span className="hidden sm:inline">{t("changePassword")}</span>
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={onSignOut}
            >
              {t("signOut")}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
