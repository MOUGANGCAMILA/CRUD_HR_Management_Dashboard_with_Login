"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/hr-api";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function PasswordResetForm({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const t = useTranslations("Hr");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const hasResetLink = Boolean(email && token);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await api("/password/reset", {
        method: "POST",
        body: JSON.stringify({
          email,
          token,
          password,
          password_confirmation: passwordConfirmation,
        }),
      });
      setComplete(true);
      setPassword("");
      setPasswordConfirmation("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("passwordResetError"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4 transition-colors dark:bg-slate-950 sm:p-8">
      <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl shadow-black/15 dark:bg-slate-900 sm:p-10">
        <div className="mb-8 flex justify-end">
          <ThemeToggle />
        </div>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
          Rumi go
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
          {t("resetPasswordTitle")}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {t("resetPasswordDescription")}
        </p>

        {complete ? (
          <div className="mt-7 grid gap-5">
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              role="status"
            >
              {t("passwordResetSuccess")}
            </p>
            <Link
              className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20"
              href="/"
            >
              {t("backToSignIn")}
            </Link>
          </div>
        ) : !hasResetLink ? (
          <div className="mt-7 grid gap-5">
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              role="alert"
            >
              {t("passwordResetInvalidLink")}
            </p>
            <Link
              className="text-sm font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
              href="/"
            >
              {t("backToSignIn")}
            </Link>
          </div>
        ) : (
          <form className="mt-7 grid gap-5" onSubmit={submit}>
            <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              {t("newPassword")}
              <input
                className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                autoComplete="new-password"
                type="password"
                minLength={12}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              {t("confirmNewPassword")}
              <input
                className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                autoComplete="new-password"
                type="password"
                minLength={12}
                required
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
              />
            </label>
            {error && (
              <p
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                role="alert"
              >
                {error}
              </p>
            )}
            <button
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20 disabled:cursor-wait disabled:opacity-60"
              disabled={busy}
            >
              {busy && (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {busy ? t("resettingPassword") : t("resetPasswordSubmit")}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
