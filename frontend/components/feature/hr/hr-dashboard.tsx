"use client";

import { useLocale, useTranslations } from "next-intl";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  api,
  ApiError,
  exportCsv,
  login,
  type Department,
  type ManagerOption,
  type Paginated,
  type StaffMember,
  type Summary,
  type User,
} from "@/lib/hr-api";
import { DashboardFooter } from "./dashboard-footer";
import { DashboardHeader, DashboardSidebar } from "./dashboard-header";
import { DepartmentsSection } from "./departments-section";
import { OverviewSection } from "./overview-section";
import { StaffSection } from "./staff-section";
import { FormActions } from "./hr-ui";

type DepartmentInput = Pick<
  Department,
  "department_name" | "location" | "annual_budget"
>;

type StaffInput = {
  first_name: string;
  last_name: string;
  gender: string;
  is_transgender: "" | "0" | "1";
  department_id: number | "";
  job_title: string;
  salary: string;
  hire_date: string;
  manager_id: number | "";
  is_active: "0" | "1";
};

type PasswordChangeInput = {
  current_password: string;
  password: string;
  password_confirmation: string;
};

const EMPTY_DEPARTMENT: DepartmentInput = {
  department_name: "",
  location: "",
  annual_budget: "",
};

const EMPTY_STAFF: StaffInput = {
  first_name: "",
  last_name: "",
  gender: "",
  is_transgender: "",
  department_id: "",
  job_title: "",
  salary: "",
  hire_date: "",
  manager_id: "",
  is_active: "1",
};

const EMPTY_PASSWORD_CHANGE: PasswordChangeInput = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

function queryString(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && String(value) !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function LoginForm({
  onLogin,
}: {
  onLogin: (user: User) => void;
}) {
  const t = useTranslations("Hr");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"signIn" | "forgotPassword">("signIn");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "forgotPassword") {
        await api("/password/forgot", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setNotice(t("passwordResetRequestSent"));
      } else {
        onLogin(await login(email, password));
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : mode === "forgotPassword"
            ? t("passwordResetRequestError")
            : t("loginError"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-slate-100 p-4 transition-colors dark:bg-slate-950 sm:p-8">
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-32 size-96 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/20" />
        <div className="absolute -bottom-40 -right-20 size-[32rem] rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-500/15" />
      </div>
      <section className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-black/15 transition-colors dark:bg-slate-900 dark:shadow-black/30 lg:grid-cols-[1.05fr_.95fr]">
        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-950 p-12 text-white lg:flex">
          <div aria-hidden="true" className="absolute -right-24 top-20 size-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-8 top-36 size-48 rounded-full border border-white/10" />
          <div className="relative flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/15 text-lg font-bold ring-1 ring-white/20">R</span>
            <span className="text-sm font-bold tracking-[0.08em]">Rumi go</span>
          </div>
          <div className="relative max-w-md">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-emerald-200">{t("secureWorkspace")}</p>
            <h2 className="text-4xl font-semibold leading-tight tracking-tight">{t("peopleOperations")}</h2>
            <p className="mt-5 text-sm leading-7 text-emerald-50/80">{t("signInDescription")}</p>
          </div>
          <p className="relative text-xs text-emerald-100/60">{t("dashboardLabel")}</p>
        </div>

        <div className="flex items-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-6 flex justify-end">
              <ThemeToggle />
            </div>
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-700 text-lg font-bold text-white">R</span>
              <span className="text-sm font-bold tracking-[0.08em] text-slate-900 dark:text-white">Rumi go</span>
            </div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">{t("secureWorkspace")}</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {mode === "signIn" ? t("signInTitle") : t("forgotPasswordTitle")}
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {mode === "signIn"
                ? t("signInDescription")
                : t("forgotPasswordDescription")}
            </p>

            <form className="mt-8 grid gap-5" onSubmit={submit}>
              <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                {t("email")}
                <input
                  className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                  autoComplete="username"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              {mode === "signIn" && (
                <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t("password")}
                  <input
                    className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                    autoComplete="current-password"
                    type="password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>
              )}
              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300" role="status">
                  {notice}
                </p>
              )}
              <button
                className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20 disabled:cursor-wait disabled:opacity-60"
                disabled={busy}
              >
                {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                {mode === "signIn"
                  ? busy
                    ? t("signingIn")
                    : t("signIn")
                  : busy
                    ? t("sendingResetLink")
                    : t("sendResetLink")}
              </button>
            </form>
            <button
              className="mt-5 text-sm font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
              type="button"
              onClick={() => {
                setMode(mode === "signIn" ? "forgotPassword" : "signIn");
                setError("");
                setNotice("");
              }}
            >
              {mode === "signIn" ? t("forgotPassword") : t("backToSignIn")}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export function HrDashboard() {
  const t = useTranslations("Hr");
  const locale = useLocale();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [genders, setGenders] = useState<string[]>([]);
  const [staffPage, setStaffPage] = useState<Paginated<StaffMember> | null>(null);
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [departmentLocation, setDepartmentLocation] = useState("");
  const [departmentSearchInput, setDepartmentSearchInput] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [staffDepartment, setStaffDepartment] = useState("");
  const [staffGender, setStaffGender] = useState("");
  const [staffStatus, setStaffStatus] = useState("");
  const [staffSearchInput, setStaffSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [activeDepartment, setActiveDepartment] = useState<Department | null>(null);
  const [departmentForm, setDepartmentForm] =
    useState<DepartmentInput>(EMPTY_DEPARTMENT);
  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(null);
  const [staffForm, setStaffForm] = useState<StaffInput>(EMPTY_STAFF);
  const [formKind, setFormKind] = useState<"department" | "staff" | null>(null);
  const [managerSearch, setManagerSearch] = useState("");
  const [managerMatches, setManagerMatches] = useState<ManagerOption[]>([]);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordForm, setPasswordForm] =
    useState<PasswordChangeInput>(EMPTY_PASSWORD_CHANGE);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const currentUser = await api<User>("/me");
        if (active) setUser(currentUser);
      } catch (requestError) {
        if (active && (!(requestError instanceof ApiError) || requestError.status !== 401)) {
          setError(
            requestError instanceof Error ? requestError.message : t("loadError"),
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, [t]);

  const loadData = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [nextSummary, departmentResult, staffResult] = await Promise.all([
        api<Summary>("/dashboard/summary"),
        api<Paginated<Department>>(
          `/departments${queryString({
            search: departmentSearch,
            location: departmentLocation,
            per_page: 100,
          })}`,
        ),
        api<Paginated<StaffMember>>(
          `/staff${queryString({
            search: staffSearch,
            department_id: staffDepartment,
            gender: staffGender,
            status: staffStatus,
            page,
            per_page: 25,
          })}`,
        ),
      ]);
      setSummary(nextSummary);
      setDepartments(departmentResult.data);
      setLocations(departmentResult.locations ?? []);
      setStaff(staffResult.data);
      setGenders(staffResult.genders ?? []);
      setStaffPage(staffResult);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("loadError"));
    } finally {
      setBusy(false);
    }
  }, [
    departmentLocation,
    departmentSearch,
    page,
    staffDepartment,
    staffGender,
    staffSearch,
    staffStatus,
    t,
  ]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function refresh() {
      await loadData();
    }
    if (active) void refresh();
    return () => {
      active = false;
    };
  }, [loadData, user]);

  useEffect(() => {
    if (formKind !== "staff" || managerSearch.trim().length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: managerSearch.trim(),
          exclude: String(activeStaff?.staff_id ?? 0),
        });
        const matches = await api<ManagerOption[]>(
          `/staff/managers?${params.toString()}`,
          { signal: controller.signal },
        );
        setManagerMatches(matches);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setManagerMatches([]);
          setError(
            requestError instanceof Error ? requestError.message : t("managerSearchError"),
          );
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeStaff?.staff_id, formKind, managerSearch, t]);

  const payroll = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(summary?.annual_payroll ?? 0),
    [locale, summary?.annual_payroll],
  );

  function openDepartmentForm(department?: Department) {
    setError("");
    setNotice("");
    setActiveDepartment(department ?? null);
    setDepartmentForm(
      department
        ? {
            department_name: department.department_name,
            location: department.location,
            annual_budget: department.annual_budget,
          }
        : { ...EMPTY_DEPARTMENT },
    );
    setFormKind("department");
  }

  function openStaffForm(person?: StaffMember) {
    setError("");
    setNotice("");
    setManagerMatches([]);
    setActiveStaff(person ?? null);
    setStaffForm(
      person
        ? {
            first_name: person.first_name,
            last_name: person.last_name,
            gender: person.gender,
            is_transgender:
              person.is_transgender === null
                ? ""
                : person.is_transgender
                  ? "1"
                  : "0",
            department_id: person.department_id ?? "",
            job_title: person.job_title,
            salary: person.salary,
            hire_date: person.hire_date.slice(0, 10),
            manager_id: person.manager_id ?? "",
            is_active: person.is_active ? "1" : "0",
          }
        : { ...EMPTY_STAFF },
    );
    setManagerSearch(
      person?.manager
        ? `${person.manager.first_name} ${person.manager.last_name}`
        : "",
    );
    setFormKind("staff");
  }

  function closeForm() {
    setFormKind(null);
    setActiveDepartment(null);
    setActiveStaff(null);
    setManagerSearch("");
    setManagerMatches([]);
    setError("");
  }

  async function submitDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const savedDepartment = await api<Department>(
        activeDepartment
          ? `/departments/${activeDepartment.department_id}`
          : "/departments",
        {
          method: activeDepartment ? "PUT" : "POST",
          body: JSON.stringify(departmentForm),
        },
      );
      closeForm();
      setNotice(
        activeDepartment
          ? t("departmentUpdated", { name: departmentForm.department_name, id: savedDepartment.department_id })
          : t("departmentCreated", { name: departmentForm.department_name, id: savedDepartment.department_id }),
      );
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("saveError"));
    } finally {
      setBusy(false);
    }
  }

  async function submitStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const {
      department_id,
      manager_id,
      is_transgender,
      salary,
      is_active,
      ...fields
    } = staffForm;
    const payload = {
      ...fields,
      department_id: department_id === "" ? null : Number(department_id),
      manager_id: manager_id === "" ? null : Number(manager_id),
      is_transgender: is_transgender === "" ? null : Number(is_transgender),
      salary: Number(salary),
      is_active: Number(is_active),
    };

    try {
      const savedStaff = await api<StaffMember>(
        activeStaff ? `/staff/${activeStaff.staff_id}` : "/staff",
        {
          method: activeStaff ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );
      closeForm();
      const fullName = `${fields.first_name} ${fields.last_name}`.trim();
      setNotice(
        activeStaff
          ? t("staffUpdated", { name: fullName, id: savedStaff.staff_id })
          : t("staffCreated", { name: fullName, id: savedStaff.staff_id }),
      );
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("saveError"));
    } finally {
      setBusy(false);
    }
  }

  async function removeDepartment(department: Department) {
    if (!window.confirm(t("confirmDepartmentDelete", { name: department.department_name }))) {
      return;
    }
    setError("");
    try {
      await api(`/departments/${department.department_id}`, { method: "DELETE" });
      setNotice(
        t("departmentDeleted", {
          name: department.department_name,
          id: department.department_id,
        }),
      );
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("deleteError"));
    }
  }

  async function removeStaff(person: StaffMember) {
    if (
      !window.confirm(
        t("confirmStaffDelete", {
          name: `${person.first_name} ${person.last_name}`,
        }),
      )
    ) {
      return;
    }
    setError("");
    try {
      await api(`/staff/${person.staff_id}`, { method: "DELETE" });
      setNotice(
        t("staffDeleted", {
          name: `${person.first_name} ${person.last_name}`,
          id: person.staff_id,
        }),
      );
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("deleteError"));
    }
  }

  async function signOut() {
    try {
      await api("/logout", { method: "POST" });
      setUser(null);
      setSummary(null);
      setDepartments([]);
      setStaff([]);
      setNotice("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t("logoutError"));
    }
  }

  function openPasswordDialog() {
    setPasswordError("");
    setPasswordForm({ ...EMPTY_PASSWORD_CHANGE });
    setPasswordDialogOpen(true);
  }

  function closePasswordDialog() {
    if (passwordBusy) return;
    setPasswordDialogOpen(false);
    setPasswordError("");
    setPasswordForm({ ...EMPTY_PASSWORD_CHANGE });
  }

  async function submitPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordBusy(true);
    setPasswordError("");

    try {
      await api("/password", {
        method: "POST",
        body: JSON.stringify(passwordForm),
      });
      setPasswordDialogOpen(false);
      setPasswordForm({ ...EMPTY_PASSWORD_CHANGE });
      setNotice(t("passwordUpdated"));
    } catch (requestError) {
      setPasswordError(
        requestError instanceof Error
          ? requestError.message
          : t("passwordChangeError"),
      );
    } finally {
      setPasswordBusy(false);
    }
  }

  function download(kind: "staff" | "departments") {
    const filters =
      kind === "staff"
        ? {
            search: staffSearch,
            department_id: staffDepartment,
            gender: staffGender,
            status: staffStatus,
          }
        : { search: departmentSearch, location: departmentLocation };
    void exportCsv(`/${kind}/export${queryString(filters)}`).catch((requestError) =>
      setError(requestError instanceof Error ? requestError.message : t("exportError")),
    );
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 text-sm font-medium text-white">
        <p className="flex items-center gap-3" role="status">
          <span className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          {t("checkingSession")}
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <LoginForm
        onLogin={(authenticatedUser) => {
          setError("");
          setUser(authenticatedUser);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar />

      <div className="lg:pl-64">
        <DashboardHeader
          user={user}
          onChangePassword={openPasswordDialog}
          onSignOut={() => void signOut()}
        />

        <main className="mx-auto max-w-[1600px] px-4 pb-10 pt-7 sm:px-6 lg:px-8" id="overview">
          {error && <p className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300" role="alert">{error}</p>}

          <OverviewSection
            summary={summary}
            payroll={payroll}
            departments={departments}
          />

          <DepartmentsSection
            departments={departments}
            locations={locations}
            searchInput={departmentSearchInput}
            location={departmentLocation}
            busy={busy}
            onSearchInputChange={setDepartmentSearchInput}
            onLocationChange={setDepartmentLocation}
            onSearch={() => setDepartmentSearch(departmentSearchInput.trim())}
            onExport={() => download("departments")}
            onAdd={() => openDepartmentForm()}
            onEdit={openDepartmentForm}
            onDelete={(department) => void removeDepartment(department)}
          />

          <StaffSection
            staff={staff}
            staffPage={staffPage}
            departments={departments}
            genders={genders}
            busy={busy}
            searchInput={staffSearchInput}
            department={staffDepartment}
            gender={staffGender}
            status={staffStatus}
            onSearchInputChange={setStaffSearchInput}
            onDepartmentChange={(value) => {
              setPage(1);
              setStaffDepartment(value);
            }}
            onGenderChange={(value) => {
              setPage(1);
              setStaffGender(value);
            }}
            onStatusChange={(value) => {
              setPage(1);
              setStaffStatus(value);
            }}
            onSearch={() => {
              setPage(1);
              setStaffSearch(staffSearchInput.trim());
            }}
            onPageChange={setPage}
            onExport={() => download("staff")}
            onAdd={() => openStaffForm()}
            onEdit={openStaffForm}
            onDelete={(person) => void removeStaff(person)}
          />
          <DashboardFooter />
        </main>
      </div>

      {notice && (
        <div className="fixed right-4 top-4 z-[60] flex w-[calc(100%-2rem)] max-w-md items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg shadow-slate-900/10 dark:border-emerald-900/60 dark:bg-emerald-950/95 dark:text-emerald-300">
          <p role="status" aria-live="polite">{notice}</p>
          <button
            className="shrink-0 rounded px-1 text-lg leading-5 text-emerald-700 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-300 dark:hover:bg-emerald-900"
            type="button"
            aria-label={t("close")}
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}

      {formKind && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) closeForm(); }}>
          <section className="my-auto max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 dark:border-slate-700 dark:bg-slate-900" role="dialog" aria-modal="true" aria-labelledby="hr-form-title">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-7">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white" id="hr-form-title">{formKind === "department" ? activeDepartment ? t("editDepartment") : t("newDepartment") : activeStaff ? t("editStaff") : t("newStaff")}</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formKind === "department" ? t("departmentFormDescription") : t("staffFormDescription")}</p>
              </div>
              <button className="grid size-9 shrink-0 place-items-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/15 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200" type="button" aria-label={t("close")} onClick={closeForm}>×</button>
            </div>
            <div className="p-5 sm:p-7">
              {formKind === "department" ? (
                <form onSubmit={submitDepartment}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={fieldLabelClass}>{t("departmentName")}<input className={inputClass} required maxLength={100} value={departmentForm.department_name} onChange={(event) => setDepartmentForm({ ...departmentForm, department_name: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("location")}<input className={inputClass} required maxLength={100} value={departmentForm.location} onChange={(event) => setDepartmentForm({ ...departmentForm, location: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("annualBudget")}<input className={inputClass} type="number" min="0" step="0.01" required value={departmentForm.annual_budget} onChange={(event) => setDepartmentForm({ ...departmentForm, annual_budget: event.target.value })} /></label>
                  </div>
                  {error && <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">{error}</p>}
                  <FormActions busy={busy} onCancel={closeForm} t={t} />
                </form>
              ) : (
                <form onSubmit={submitStaff}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={fieldLabelClass}>{t("firstName")}<input className={inputClass} required maxLength={50} value={staffForm.first_name} onChange={(event) => setStaffForm({ ...staffForm, first_name: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("lastName")}<input className={inputClass} required maxLength={50} value={staffForm.last_name} onChange={(event) => setStaffForm({ ...staffForm, last_name: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("gender")}<select className={inputClass} required value={staffForm.gender} onChange={(event) => setStaffForm({ ...staffForm, gender: event.target.value })}><option value="">{t("selectGender")}</option>{genders.map((gender) => <option key={gender}>{gender}</option>)}</select></label>
                    <label className={fieldLabelClass}>{t("transgender")}<select className={inputClass} value={staffForm.is_transgender} onChange={(event) => setStaffForm({ ...staffForm, is_transgender: event.target.value as StaffInput["is_transgender"] })}><option value="">{t("notSpecified")}</option><option value="1">{t("yes")}</option><option value="0">{t("no")}</option></select></label>
                    <label className={fieldLabelClass}>{t("department")}<select className={inputClass} value={staffForm.department_id} onChange={(event) => setStaffForm({ ...staffForm, department_id: event.target.value ? Number(event.target.value) : "" })}><option value="">{t("unassigned")}</option>{departments.map((department) => <option key={department.department_id} value={department.department_id}>{department.department_name}</option>)}</select></label>
                    <label className={fieldLabelClass}>{t("jobTitle")}<input className={inputClass} required maxLength={100} value={staffForm.job_title} onChange={(event) => setStaffForm({ ...staffForm, job_title: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("salary")}<input className={inputClass} type="number" min="0" step="0.01" required value={staffForm.salary} onChange={(event) => setStaffForm({ ...staffForm, salary: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("hireDate")}<input className={inputClass} type="date" required value={staffForm.hire_date} onChange={(event) => setStaffForm({ ...staffForm, hire_date: event.target.value })} /></label>
                    <label className={fieldLabelClass}>{t("status")}<select className={inputClass} value={staffForm.is_active} onChange={(event) => setStaffForm({ ...staffForm, is_active: event.target.value as "0" | "1" })}><option value="1">{t("active")}</option><option value="0">{t("inactive")}</option></select></label>
                    <div className={`${fieldLabelClass} sm:col-span-2`}>
                      <label htmlFor="manager-search">{t("manager")}</label>
                      <div className="relative">
                        <input id="manager-search" className={inputClass} type="search" autoComplete="off" value={managerSearch} placeholder={t("managerSearchPlaceholder")} onChange={(event) => { setManagerSearch(event.target.value); setManagerMatches([]); setStaffForm({ ...staffForm, manager_id: "" }); }} />
                        {managerMatches.length > 0 && <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-800" role="listbox">{managerMatches.map((manager) => <button className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-emerald-300" key={manager.staff_id} type="button" role="option" aria-selected={staffForm.manager_id === manager.staff_id} onClick={() => { setStaffForm({ ...staffForm, manager_id: manager.staff_id }); setManagerSearch(`${manager.first_name} ${manager.last_name}`); setManagerMatches([]); }}>{manager.first_name} {manager.last_name} <span className="text-slate-400 dark:text-slate-500">· {manager.job_title} (#{manager.staff_id})</span></button>)}</div>}
                      </div>
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{staffForm.manager_id ? t("managerSelected") : t("managerHint")}</span>
                      <button className={`${textButtonClass} justify-self-start`} type="button" onClick={() => { setStaffForm({ ...staffForm, manager_id: "" }); setManagerSearch(""); setManagerMatches([]); }}>{t("clearManager")}</button>
                    </div>
                  </div>
                  {error && <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">{error}</p>}
                  <FormActions busy={busy} onCancel={closeForm} t={t} />
                </form>
              )}
            </div>
          </section>
        </div>
      )}

      {passwordDialogOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePasswordDialog();
          }}
        >
          <section
            className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 dark:border-slate-700 dark:bg-slate-900"
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-dialog-title"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-7">
              <div>
                <h2
                  className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white"
                  id="password-dialog-title"
                >
                  {t("changePassword")}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {t("changePasswordDescription")}
                </p>
              </div>
              <button
                className="grid size-9 shrink-0 place-items-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/15 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                type="button"
                aria-label={t("close")}
                disabled={passwordBusy}
                onClick={closePasswordDialog}
              >
                ×
              </button>
            </div>
            <form
              className="p-5 sm:p-7"
              onSubmit={(event) => void submitPasswordChange(event)}
            >
              <div className="grid gap-4">
                <label className={fieldLabelClass}>
                  {t("currentPassword")}
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="current-password"
                    required
                    value={passwordForm.current_password}
                    onChange={(event) =>
                      setPasswordForm({
                        ...passwordForm,
                        current_password: event.target.value,
                      })
                    }
                  />
                </label>
                <label className={fieldLabelClass}>
                  {t("newPassword")}
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={passwordForm.password}
                    onChange={(event) =>
                      setPasswordForm({
                        ...passwordForm,
                        password: event.target.value,
                      })
                    }
                  />
                </label>
                <label className={fieldLabelClass}>
                  {t("confirmNewPassword")}
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={passwordForm.password_confirmation}
                    onChange={(event) =>
                      setPasswordForm({
                        ...passwordForm,
                        password_confirmation: event.target.value,
                      })
                    }
                  />
                </label>
              </div>
              {passwordError && (
                <p
                  className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  role="alert"
                >
                  {passwordError}
                </p>
              )}
              <FormActions
                busy={passwordBusy}
                onCancel={closePasswordDialog}
                t={t}
              />
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

const fieldLabelClass = "grid min-w-0 gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300";
const inputClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500";
const textButtonClass = "inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/15 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100";
