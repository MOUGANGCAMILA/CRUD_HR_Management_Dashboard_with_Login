"use client";

import { useTranslations } from "next-intl";

export function DashboardFooter() {
  const t = useTranslations("Hr");

  return (
    <footer className="py-3 text-center text-xs text-slate-400 dark:text-slate-500">
      Rumi go HR <span className="mx-1.5">·</span>
      {t("peopleOperations")}
    </footer>
  );
}
