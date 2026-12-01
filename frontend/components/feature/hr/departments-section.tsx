"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Department } from "@/lib/hr-api";
import {
  EmptyRow,
  fieldLabelClass,
  Icon,
  inputClass,
  RowActions,
  secondaryButtonClass,
  SectionHeading,
  tableCellClass,
  tableHeadClass,
} from "./hr-ui";

export function DepartmentsSection({
  departments,
  locations,
  searchInput,
  location,
  busy,
  onSearchInputChange,
  onLocationChange,
  onSearch,
  onExport,
  onAdd,
  onEdit,
  onDelete,
}: {
  departments: Department[];
  locations: string[];
  searchInput: string;
  location: string;
  busy: boolean;
  onSearchInputChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSearch: () => void;
  onExport: () => void;
  onAdd: () => void;
  onEdit: (department: Department) => void;
  onDelete: (department: Department) => void;
}) {
  const t = useTranslations("Hr");
  const locale = useLocale();

  return (
    <section
      id="departments"
      className="mb-7 scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.03] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/10"
    >
      <SectionHeading
        title={t("departments")}
        description={t("departmentDescription")}
        onExport={onExport}
        onAdd={onAdd}
        exportLabel={t("exportCsv")}
        addLabel={t("addDepartment")}
      />
      <form
        className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-[minmax(220px,1fr)_minmax(180px,.7fr)_auto] sm:items-end sm:px-6"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
      >
        <label className={fieldLabelClass}>
          {t("searchDepartments")}
          <input
            className={inputClass}
            type="search"
            value={searchInput}
            placeholder={t("departmentSearchPlaceholder")}
            onChange={(event) => onSearchInputChange(event.target.value)}
          />
        </label>
        <label className={fieldLabelClass}>
          {t("location")}
          <select
            className={inputClass}
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
          >
            <option value="">{t("allLocations")}</option>
            {locations.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <button
          className={`${secondaryButtonClass} size-10 min-h-10 justify-self-start p-0 sm:justify-self-end`}
          type="submit"
          aria-label={t("searchDepartments")}
          title={t("searchDepartments")}
        >
          <Icon name="search" />
        </button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead className="bg-white text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className={tableHeadClass}>{t("department")}</th>
              <th className={tableHeadClass}>{t("location")}</th>
              <th className={tableHeadClass}>{t("annualBudget")}</th>
              <th className={tableHeadClass}>{t("staffCount")}</th>
              <th className={tableHeadClass}>{t("actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {departments.map((department) => (
              <tr
                className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                key={department.department_id}
              >
                <td className={tableCellClass}>
                  <span className="block font-semibold text-slate-800 dark:text-slate-100">
                    {department.department_name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400 dark:text-slate-500">
                    ID {department.department_id}
                  </span>
                </td>
                <td className={tableCellClass}>{department.location}</td>
                <td className={tableCellClass}>
                  {new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency: "USD",
                  }).format(Number(department.annual_budget))}
                </td>
                <td className={tableCellClass}>
                  <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {department.staff_count}
                  </span>
                </td>
                <td className={tableCellClass}>
                  <RowActions
                    edit={() => onEdit(department)}
                    remove={() => onDelete(department)}
                    editLabel={t("edit")}
                    deleteLabel={t("delete")}
                  />
                </td>
              </tr>
            ))}
            {departments.length === 0 && (
              <EmptyRow
                colSpan={5}
                text={busy ? t("loading") : t("noDepartments")}
              />
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
