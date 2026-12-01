"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Department, Summary } from "@/lib/hr-api";
import { Icon, StatCard } from "./hr-ui";

export function OverviewSection({
  summary,
  payroll,
  departments,
}: {
  summary: Summary | null;
  payroll: string;
  departments: Department[];
}) {
  const t = useTranslations("Hr");

  return (
    <>
      <section
        className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
        aria-label={t("summary")}
      >
        <StatCard
          icon="staff"
          label={t("totalStaff")}
          value={summary?.total_staff ?? "—"}
        />
        <StatCard
          icon="staff"
          label={t("activeStaff")}
          value={summary?.active_staff ?? "—"}
        />
        <StatCard
          icon="department"
          label={t("departments")}
          value={summary?.department_count ?? "—"}
        />
        <StatCard icon="payroll" label={t("annualPayroll")} value={payroll} />
        <StatCard
          icon="staff"
          label={t("unassignedStaff")}
          value={summary?.unassigned_staff ?? "—"}
        />
        <StatCard
          icon="calendar"
          label={t("newHires")}
          value={summary?.new_hires_this_year ?? "—"}
        />
      </section>
      <StaffAnalytics departments={departments} summary={summary} />
    </>
  );
}

function StaffAnalytics({
  departments,
  summary,
}: {
  departments: Department[];
  summary: Summary | null;
}) {
  const t = useTranslations("Hr");
  const locale = useLocale();
  const numberFormat = new Intl.NumberFormat(locale);
  const sortedDepartments = [...departments].sort(
    (first, second) => second.staff_count - first.staff_count,
  );
  const departmentRows = sortedDepartments
    .slice(0, 5)
    .map((department) => ({
      name: department.department_name,
      count: department.staff_count,
    }));
  const otherDepartmentCount = sortedDepartments
    .slice(5)
    .reduce((total, department) => total + department.staff_count, 0);

  if (otherDepartmentCount > 0) {
    departmentRows.push({
      name: t("otherDepartments"),
      count: otherDepartmentCount,
    });
  }

  const maxDepartmentCount = Math.max(
    1,
    ...departmentRows.map((department) => department.count),
  );
  const totalStaff = summary?.total_staff ?? 0;
  const activeStaff = Math.min(summary?.active_staff ?? 0, totalStaff);
  const inactiveStaff = Math.max(0, totalStaff - activeStaff);
  const activePercentage =
    totalStaff > 0 ? Math.round((activeStaff / totalStaff) * 100) : 0;
  const inactivePercentage = totalStaff > 0 ? 100 - activePercentage : 0;

  return (
    <section
      className="mb-8 grid gap-4 xl:grid-cols-2"
      aria-label={t("analytics")}
    >
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.03] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/10 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              {t("departmentDistribution")}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {t("departmentDistributionDescription")}
            </p>
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Icon name="department" />
          </span>
        </div>
        {departmentRows.length > 0 ? (
          <div className="space-y-4">
            {departmentRows.map((department) => (
              <div key={department.name}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {department.name}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {numberFormat.format(department.count)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-[width]"
                    style={{
                      width: `${(department.count / maxDepartmentCount) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            {t("noChartData")}
          </p>
        )}
      </article>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.03] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/10 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              {t("workforceStatus")}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {t("workforceStatusDescription")}
            </p>
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
            <Icon name="staff" />
          </span>
        </div>
        <div
          className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="img"
          aria-label={t("workforceChartLabel", {
            active: numberFormat.format(activeStaff),
            inactive: numberFormat.format(inactiveStaff),
          })}
        >
          <span
            className="h-full bg-emerald-500 transition-[width]"
            style={{ width: `${activePercentage}%` }}
          />
          <span
            className="h-full bg-amber-400 transition-[width]"
            style={{ width: `${inactivePercentage}%` }}
          />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-emerald-50/80 p-3 dark:bg-emerald-500/10">
            <div className="flex items-center gap-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-500" />
              {t("active")}
            </div>
            <p className="mt-2 text-lg font-semibold tabular-nums text-slate-950 dark:text-white">
              {numberFormat.format(activeStaff)}
              <span className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {activePercentage}%
              </span>
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/80 p-3 dark:bg-amber-500/10">
            <div className="flex items-center gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              <span className="size-2 rounded-full bg-amber-400" />
              {t("inactive")}
            </div>
            <p className="mt-2 text-lg font-semibold tabular-nums text-slate-950 dark:text-white">
              {numberFormat.format(inactiveStaff)}
              <span className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {inactivePercentage}%
              </span>
            </p>
          </div>
        </div>
      </article>
    </section>
  );
}
