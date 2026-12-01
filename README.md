# HR Management Dashboard

The original PHP/MySQL dashboard is integrated into a Laravel API and localized Next.js frontend. The application manages the existing `staff` and `departments` tables, including manager relationships, search/filtering, pagination, summaries, and CSV export.

## Run locally

1. Configure the Laravel database in `backend/.env` and set `FRONTEND_URL=http://localhost:3000`.
2. From `backend/`, run `php artisan migrate` and `php artisan serve`.
3. Create the first dashboard account with `php artisan hr:admin`. The command prompts for the administrator details and a password of at least 12 characters.
4. From `frontend/`, run `npm run dev`.
5. Open `http://localhost:3000/en` or `http://localhost:3000/fr` and sign in.

The frontend defaults to `http://localhost:8000/api`; override it in `frontend/.env.local` with `NEXT_PUBLIC_API_URL`. Keep the frontend and API on the same host name (`localhost`, not a mix of `localhost` and `127.0.0.1`) for the Sanctum session cookie. The configured CORS origin and `SANCTUM_STATEFUL_DOMAINS` must match the frontend host and port.

## Backend and API

- `backend/app/Models/` defines `Staff` and `Department` models against the original schema.
- `backend/app/Http/Controllers/Api/` implements login/logout, dashboard metrics, staff and department CRUD, manager lookup, and CSV exports.
- `backend/database/migrations/` adopts the original schema. Existing populated tables are preserved; a fresh database gets the schema but no dataset.
- `backend/routes/api.php` protects dashboard and HR data routes with Sanctum. Login is rate-limited; there is no public registration endpoint.
- Use `php artisan hr:admin` to provision the initial administrator.

Staff and department endpoints are under `/api/staff` and `/api/departments`; `/api/dashboard/summary` supplies the overview cards. The APIs return Laravel JSON validation errors (`422`) and conflict responses (`409`) when a department has assigned staff or a staff member still manages reports. CSV export endpoints use the current filters and guard against spreadsheet formula injection.

## Frontend

`frontend/app/[locale]/` serves the `/en` and `/fr` dashboard. The HR feature lives in `frontend/components/feature/hr/`, theme setup and controls live in `frontend/components/theme/`, and `frontend/lib/hr-api.ts` centralizes credentialed API and CSRF requests. The dashboard requests staff in pages of 25 rather than loading the full staff dataset into the browser. The theme provider uses system preferences by default and stores the user's light/dark choice.