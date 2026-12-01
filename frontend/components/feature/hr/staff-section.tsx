"use client";

import { useLocale, useTranslations } from "next-intl";
import type {
  Department,
  Paginated,
  StaffMember,
} from "@/lib/hr-api";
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

export function StaffSection({
  staff,
  staffPage,
  departments,
  genders,
  busy,
  searchInput,
  department,
  gender,
  status,
  onSearchInputChange,
  onDepartmentChange,
  onGenderChange,
  onStatusChange,
  onSearch,
  onPageChange,
  onExport,
  onAdd,
  onEdit,
  onDelete,
}: {
  staff: StaffMember[];
  staffPage: Paginated<StaffMember> | null;
  departments: Department[];
  genders: string[];
  busy: boolean;
  searchInput: string;
  department: string;
  gender: string;
  status: string;
  onSearchInputChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSearch: () => void;
  onPageChange: (page: number) => void;
  onExport: () => void;
  onAdd: () => void;
  onEdit: (person: StaffMember) => void;
  onDelete: (person: StaffMember) => void;
}) {
  const t = useTranslations("Hr");
  const locale = useLocale();

  return (
    <section
      id="staff"
      className="mb-7 scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.03] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/10"
    >
      <SectionHeading
        title={t("staffDirectory")}
        description={t("staffDescription")}
        onExport={onExport}
        onAdd={onAdd}
        exportLabel={t("exportCsv")}
        addLabel={t("addStaff")}
      />
      <form
        className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_repeat(3,minmax(140px,1fr))_auto] sm:px-6 sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
      >
        <label className={fieldLabelClass}>
          {t("searchStaff")}
          <input
            className={inputClass}
            type="search"
            value={searchInput}
            placeholder={t("staffSearchPlaceholder")}
            onChange={(event) => onSearchInputChange(event.target.value)}
          />
        </label>
        <label className={fieldLabelClass}>
          {t("department")}
          <select
            className={inputClass}
            value={department}
            onChange={(event) => onDepartmentChange(event.target.value)}
          >
            <option value="">{t("allDepartments")}</option>
            {departments.map((item) => (
              <option key={item.department_id} value={item.department_id}>
                {item.department_name}
              </option>
            ))}
          </select>
        </label>
        <label className={fieldLabelClass}>
          {t("gender")}
          <select
            className={inputClass}
            value={gender}
            onChange={(event) => onGenderChange(event.target.value)}
          >
            <option value="">{t("allGenders")}</option>
            {genders.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className={fieldLabelClass}>
          {t("status")}
          <select
            className={inputClass}
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="">{t("allStatuses")}</option>
            <option value="active">{t("active")}</option>
            <option value="inactive">{t("inactive")}</option>
          </select>
        </label>
        <button
          className={`${secondaryButtonClass} size-10 min-h-10 justify-self-start p-0 sm:justify-self-end`}
          type="submit"
          aria-label={t("searchStaff")}
          title={t("searchStaff")}
        >
          <Icon name="search" />
        </button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1280px] border-collapse text-left text-sm">
          <thead className="bg-white text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className={tableHeadClass}>{t("staffMember")}</th>
              <th className={tableHeadClass}>{t("department")}</th>
              <th className={tableHeadClass}>{t("jobTitle")}</th>
              <th className={tableHeadClass}>{t("gender")}</th>
              <th className={tableHeadClass}>{t("transgender")}</th>
              <th className={tableHeadClass}>{t("salary")}</th>
              <th className={tableHeadClass}>{t("hireDate")}</th>
              <th className={tableHeadClass}>{t("manager")}</th>
              <th className={tableHeadClass}>{t("status")}</th>
              <th className={tableHeadClass}>{t("actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {staff.map((person) => (
              <tr
                className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                key={person.staff_id}
              >
                <td className={tableCellClass}>
                  <span className="block whitespace-nowrap font-semibold text-slate-800 dark:text-slate-100">
                    {person.first_name} {person.last_name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400 dark:text-slate-500">
                    ID {person.staff_id}
                  </span>
                </td>
                <td className={tableCellClass}>
                  {person.department?.department_name ?? t("unassigned")}
                </td>
                <td className={tableCellClass}>{person.job_title}</td>
                <td className={tableCellClass}>{person.gender}</td>
                <td className={tableCellClass}>
                  {person.is_transgender === null
                    ? t("notSpecified")
                    : person.is_transgender
                      ? t("yes")
                      : t("no")}
                </td>
                <td className={tableCellClass}>
                  {new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 2,
                  }).format(Number(person.salary))}
                </td>
                <td className={tableCellClass}>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  }).format(new Date(`${person.hire_date}T00:00:00Z`))}
                </td>
                <td className={tableCellClass}>
                  {person.manager
                    ? `${person.manager.first_name} ${person.manager.last_name}`
                    : "—"}
                </td>
                <td className={tableCellClass}>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      person.is_active
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {person.is_active ? t("active") : t("inactive")}
                  </span>
                </td>
                <td className={tableCellClass}>
                  <RowActions
                    edit={() => onEdit(person)}
                    remove={() => onDelete(person)}
                    editLabel={t("edit")}
                    deleteLabel={t("delete")}
                  />
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <EmptyRow colSpan={10} text={busy ? t("loading") : t("noStaff")} />
            )}
          </tbody>
        </table>
      </div>
      {staffPage && staffPage.total > 0 && (
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            {t("showingResults", {
              from: staffPage.from ?? 0,
              to: staffPage.to ?? 0,
              total: staffPage.total,
            })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={secondaryButtonClass}
              disabled={staffPage.current_page <= 1 || busy}
              onClick={() => onPageChange(staffPage.current_page - 1)}
            >
              <Icon name="previous" />
              {t("previous")}
            </button>
            <form
              className="flex items-center gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                const requestedPage = Number(
                  new FormData(event.currentTarget).get("page"),
                );
                if (Number.isInteger(requestedPage)) {
                  onPageChange(
                    Math.min(
                      staffPage.last_page,
                      Math.max(1, requestedPage),
                    ),
                  );
                }
              }}
            >
              <label className="sr-only" htmlFor="staff-page-input">
                {t("pageNumber")}
              </label>
              <input
                key={staffPage.current_page}
                className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                id="staff-page-input"
                type="number"
                name="page"
                min={1}
                max={staffPage.last_page}
                defaultValue={staffPage.current_page}
                aria-label={t("pageNumber")}
              />
              <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                {t("pageOf", {
                  page: staffPage.current_page,
                  pages: staffPage.last_page,
                })}
              </span>
              <button
                className={secondaryButtonClass}
                type="submit"
                disabled={busy}
                aria-label={t("goToPage")}
                title={t("goToPage")}
              >
                {t("goToPage")}
              </button>
            </form>
            <button
              className={secondaryButtonClass}
              disabled={staffPage.current_page >= staffPage.last_page || busy}
              onClick={() => onPageChange(staffPage.current_page + 1)}
            >
              {t("next")}
              <Icon name="next" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
