import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { Suspense } from "react";
import { PasswordResetForm } from "@/components/feature/hr/password-reset-form";
import { routing } from "@/i18n/routing";

export default function PasswordResetPage(props: PageProps<"/[locale]/reset-password">) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-slate-100 p-4 dark:bg-slate-950">
          <div
            aria-hidden="true"
            className="h-64 w-full max-w-md animate-pulse rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
          />
        </main>
      }
    >
      <PasswordResetPageContent {...props} />
    </Suspense>
  );
}

async function PasswordResetPageContent({
  params,
  searchParams,
}: PageProps<"/[locale]/reset-password">) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <PasswordResetForm
      email={typeof query.email === "string" ? query.email : ""}
      token={typeof query.token === "string" ? query.token : ""}
    />
  );
}
