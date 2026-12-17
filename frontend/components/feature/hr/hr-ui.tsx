"use client";

import { useTranslations } from "next-intl";

export type IconName =
  | "overview"
  | "department"
  | "staff"
  | "payroll"
  | "calendar"
  | "plus"
  | "key"
  | "download"
  | "edit"
  | "delete"
  | "previous"
  | "next"
  | "search";

export const fieldLabelClass =
  "grid min-w-0 gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300";
export const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500";
export const primaryButtonClass =
  "inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButtonClass =
  "inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800";
export const tableHeadClass = "whitespace-nowrap px-4 py-3.5 sm:px-5";
export const tableCellClass =
  "px-4 py-3.5 text-slate-600 dark:text-slate-300 sm:px-5";

export function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
    department:
      "M3 21h18 M5 21V5l7-3 7 3v16 M9 9h1 M14 9h1 M9 13h1 M14 13h1 M10 21v-4h4v4",
    staff:
      "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
    payroll: "M12 2v20 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
    calendar:
      "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z",
    plus: "M12 5v14 M5 12h14",
    key: "M21 2l-7.4 7.4 M15.5 7.5a5 5 0 1 1-7.07 7.07 5 5 0 0 1 7.07-7.07z M11 12l-2 2 M8 15l-2 2",
    download:
      "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",
    edit: "M12 20h9 M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z",
    delete: "M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6 M10 11v5 M14 11v5",
    previous: "M15 18l-6-6 6-6",
    next: "M9 18l6-6-6-6",
    search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z M21 21l-4.35-4.35",
  };

  return (
    <svg
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function StatCard({
  icon,
  label,
  value,
}: {
  icon: "staff" | "department" | "payroll" | "calendar";
  label: string;
  value: string | number;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.03] transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/10 sm:p-5">
      <span className="mb-4 grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
        <Icon name={icon} />
      </span>
      <span className="block truncate text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <strong className="mt-1 block truncate text-xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
        {value}
      </strong>
    </article>
  );
}

export function SectionHeading({
  title,
  description,
  onExport,
  onAdd,
  exportLabel,
  addLabel,
}: {
  title: string;
  description: string;
  onExport: () => void;
  onAdd: () => void;
  exportLabel: string;
  addLabel: string;
}) {
  return (
    <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          className={secondaryButtonClass}
          type="button"
          onClick={onExport}
        >
          <Icon name="download" />
          {exportLabel}
        </button>
        <button className={primaryButtonClass} type="button" onClick={onAdd}>
          <Icon name="plus" />
          {addLabel}
        </button>
      </div>
    </div>
  );
}

export function RowActions({
  edit,
  remove,
  editLabel,
  deleteLabel,
}: {
  edit: () => void;
  remove: () => void;
  editLabel: string;
  deleteLabel: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/15 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
        type="button"
        onClick={edit}
      >
        <Icon name="edit" />
        {editLabel}
      </button>
      <button
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500/15 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
        type="button"
        onClick={remove}
      >
        <Icon name="delete" />
        {deleteLabel}
      </button>
    </div>
  );
}

export function EmptyRow({
  colSpan,
  text,
}: {
  colSpan: number;
  text: string;
}) {
  return (
    <tr>
      <td
        className="px-5 py-12 text-center text-sm text-slate-400 dark:text-slate-500"
        colSpan={colSpan}
      >
        {text}
      </td>
    </tr>
  );
}

export function FormActions({
  busy,
  onCancel,
  t,
}: {
  busy: boolean;
  onCancel: () => void;
  t: ReturnType<typeof useTranslations<"Hr">>;
}) {
  return (
    <div className="mt-7 flex justify-end gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
      <button
        type="button"
        className={secondaryButtonClass}
        disabled={busy}
        onClick={onCancel}
      >
        {t("cancel")}
      </button>
      <button
        type="submit"
        className={primaryButtonClass}
        disabled={busy}
      >
        {busy && (
          <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        )}
        {busy ? t("saving") : t("save")}
      </button>
    </div>
  );
}
