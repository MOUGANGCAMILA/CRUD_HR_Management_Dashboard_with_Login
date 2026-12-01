<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        $staff = $this->filteredQuery($request)
            ->with([
                'department:department_id,department_name,location',
                'manager:staff_id,first_name,last_name,job_title',
            ])
            ->orderBy('staff_id')
            ->paginate($perPage);

        return response()->json([
            ...$staff->toArray(),
            'genders' => Staff::query()->whereNotNull('gender')->distinct()->orderBy('gender')->pluck('gender'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $staff = Staff::create($this->validatedData($request));
        $staff->load(['department:department_id,department_name,location', 'manager:staff_id,first_name,last_name,job_title']);

        return response()->json($staff, 201);
    }

    public function show(Staff $staff): JsonResponse
    {
        return response()->json($staff->load([
            'department:department_id,department_name,location',
            'manager:staff_id,first_name,last_name,job_title',
        ]));
    }

    public function update(Request $request, Staff $staff): JsonResponse
    {
        $staff->update($this->validatedData($request, $staff));

        return response()->json($staff->refresh()->load([
            'department:department_id,department_name,location',
            'manager:staff_id,first_name,last_name,job_title',
        ]));
    }

    public function destroy(Staff $staff): JsonResponse
    {
        if ($staff->reports()->exists()) {
            return response()->json([
                'message' => 'This staff member cannot be deleted while they manage other staff.',
            ], 409);
        }

        try {
            DB::transaction(fn () => $staff->delete());
        } catch (QueryException $exception) {
            if (! $this->isForeignKeyViolation($exception)) {
                throw $exception;
            }

            return response()->json([
                'message' => 'This staff member cannot be deleted while they manage other staff.',
            ], 409);
        }

        return response()->json(null, 204);
    }

    public function managers(Request $request): JsonResponse
    {
        $excludeId = max(0, (int) $request->query('exclude', 0));
        $selectedId = max(0, (int) $request->query('id', 0));

        $query = Staff::query()
            ->select(['staff_id', 'first_name', 'last_name', 'job_title'])
            ->where('staff_id', '<>', $excludeId);

        if ($selectedId > 0) {
            return response()->json($query->whereKey($selectedId)->get());
        }

        $term = mb_substr(trim((string) $request->query('q', '')), 0, 80);
        if (mb_strlen($term) < 2) {
            return response()->json([]);
        }

        $query->where(function ($query) use ($term) {
            $query->where('first_name', 'like', "%{$term}%")
                ->orWhere('last_name', 'like', "%{$term}%")
                ->orWhere('job_title', 'like', "%{$term}%")
                ->orWhere('staff_id', 'like', "%{$term}%");
        });

        return response()->json(
            $query->orderBy('last_name')->orderBy('first_name')->limit(15)->get()
        );
    }

    public function genders(): JsonResponse
    {
        return response()->json(
            Staff::query()->whereNotNull('gender')->distinct()->orderBy('gender')->pluck('gender')
        );
    }

    public function export(Request $request): StreamedResponse
    {
        $query = $this->filteredQuery($request)
            ->with([
                'department:department_id,department_name',
                'manager:staff_id,first_name,last_name',
            ])
            ->orderBy('staff_id');

        return response()->streamDownload(function () use ($query): void {
            $stream = fopen('php://output', 'wb');
            if ($stream === false) {
                throw new \RuntimeException('Unable to open the CSV output stream.');
            }

            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, [
                'Staff ID', 'First name', 'Last name', 'Department', 'Job title',
                'Gender', 'Transgender', 'Salary', 'Hire date', 'Manager', 'Status',
            ]);
            $query->chunk(1000, function ($people) use ($stream): void {
                foreach ($people as $person) {
                    fputcsv($stream, [
                        $person->staff_id,
                        $this->safeCsvValue($person->first_name),
                        $this->safeCsvValue($person->last_name),
                        $this->safeCsvValue($person->department?->department_name ?? ''),
                        $this->safeCsvValue($person->job_title),
                        $this->safeCsvValue($person->gender),
                        $person->is_transgender === null ? 'Not specified' : ($person->is_transgender ? 'Yes' : 'No'),
                        $person->salary,
                        $person->hire_date->format('Y-m-d'),
                        $this->safeCsvValue(trim(($person->manager?->first_name ?? '').' '.($person->manager?->last_name ?? ''))),
                        $person->is_active ? 'Active' : 'Inactive',
                    ]);
                }
            });

            fclose($stream);
        }, 'staff-'.now()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=utf-8']);
    }

    private function filteredQuery(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $departmentId = (int) $request->query('department_id', 0);
        $gender = trim((string) $request->query('gender', ''));
        $status = (string) $request->query('status', '');

        return Staff::query()
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('job_title', 'like', "%{$search}%")
                        ->orWhere('staff_id', 'like', "%{$search}%");
                    $query->orWhereHas('department', fn ($department) => $department->where('department_name', 'like', "%{$search}%"));
                });
            })
            ->when($departmentId > 0, fn ($query) => $query->where('department_id', $departmentId))
            ->when($gender !== '', fn ($query) => $query->where('gender', $gender))
            ->when(
                in_array($status, ['active', 'inactive'], true),
                fn ($query) => $query->where('is_active', $status === 'active')
            );
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedData(Request $request, ?Staff $staff = null): array
    {
        return $request->validate([
            'staff_id' => [
                $staff ? 'prohibited' : 'required',
                'integer',
                'min:1',
                Rule::unique('staff', 'staff_id'),
            ],
            'first_name' => ['required', 'string', 'max:50'],
            'last_name' => ['required', 'string', 'max:50'],
            'gender' => ['required', 'string', 'max:20'],
            'is_transgender' => ['nullable', 'boolean'],
            'department_id' => ['nullable', 'integer', 'exists:departments,department_id'],
            'job_title' => ['required', 'string', 'max:100'],
            'salary' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'hire_date' => ['required', 'date'],
            'manager_id' => [
                'nullable',
                'integer',
                Rule::notIn($staff ? [$staff->staff_id] : []),
                'exists:staff,staff_id',
            ],
            'is_active' => ['required', 'boolean'],
        ]);
    }

    private function isForeignKeyViolation(QueryException $exception): bool
    {
        return in_array($exception->errorInfo[0] ?? null, ['23000', '23503'], true)
            || in_array((int) ($exception->errorInfo[1] ?? 0), [19, 1451], true);
    }

    private function safeCsvValue(string $value): string
    {
        return preg_match('/^[\t\r ]*[=+\-@]/', $value) === 1 ? "'".$value : $value;
    }
}
