const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
).replace(/\/+$/, "");

export type User = {
  id: number;
  name: string;
  email: string;
};

export type Department = {
  department_id: number;
  department_name: string;
  location: string;
  annual_budget: string;
  staff_count: number;
};

export type ManagerOption = {
  staff_id: number;
  first_name: string;
  last_name: string;
  job_title: string;
};

export type StaffMember = ManagerOption & {
  gender: string;
  is_transgender: boolean | null;
  department_id: number | null;
  job_title: string;
  salary: string;
  hire_date: string;
  manager_id: number | null;
  is_active: boolean;
  department: Pick<Department, "department_id" | "department_name" | "location"> | null;
  manager: ManagerOption | null;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  locations?: string[];
  genders?: string[];
};

export type Summary = {
  total_staff: number;
  active_staff: number;
  department_count: number;
  annual_payroll: number;
  unassigned_staff: number;
  new_hires_this_year: number;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function responseMessage(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (
    body &&
    typeof body === "object" &&
    "errors" in body &&
    body.errors &&
    typeof body.errors === "object"
  ) {
    const firstError = Object.values(body.errors)
      .flatMap((messages) => (Array.isArray(messages) ? messages : []))
      .find((message): message is string => typeof message === "string");
    if (firstError) return firstError;
  }
  if (
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }
  return `Request failed (${response.status}).`;
}

async function getCsrfCookie(): Promise<void> {
  const response = await fetch(
    `${API_BASE.replace(/\/api$/, "")}/sanctum/csrf-cookie`,
    { credentials: "include", headers: { Accept: "application/json" } },
  );
  if (!response.ok) {
    throw new ApiError("Could not start a secure login session.", response.status);
  }
}

function csrfHeader(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("XSRF-TOKEN="));
  if (!cookie) return {};
  return { "X-XSRF-TOKEN": decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) };
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    for (const [name, value] of Object.entries(csrfHeader())) {
      headers.set(name, value);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    throw new ApiError(await responseMessage(response), response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<User> {
  await getCsrfCookie();
  return api<User>("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function exportCsv(path: string): Promise<void> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { Accept: "text/csv, application/json" },
  });
  if (!response.ok) {
    throw new ApiError(await responseMessage(response), response.status);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = response.headers
    .get("Content-Disposition")
    ?.match(/filename="?([^";]+)"?/)?.[1] ?? "hr-export.csv";
  link.click();
  URL.revokeObjectURL(url);
}
