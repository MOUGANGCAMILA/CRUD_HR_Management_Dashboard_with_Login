<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DepartmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $location = trim((string) $request->query('location', ''));
        $perPage = min(max((int) $request->query('per_page', 50), 1), 100);

        $departments = Department::query()
            ->withCount('staff')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('department_name', 'like', "%{$search}%")
                        ->orWhere('location', 'like', "%{$search}%");
                    $query->orWhere('department_id', 'like', "%{$search}%");
                });
            })
            ->when($location !== '', fn ($query) => $query->where('location', $location))
            ->orderBy('department_name')
            ->paginate($perPage);

        return response()->json([
            ...$departments->toArray(),
            'locations' => Department::query()
                ->whereNotNull('location')
                ->distinct()
                ->orderBy('location')
                ->pluck('location'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $department = Department::create($this->validatedData($request));
        $department->loadCount('staff');

        return response()->json($department, 201);
    }

    public function show(Department $department): JsonResponse
    {
        return response()->json($department->loadCount('staff'));
    }

    public function update(Request $request, Department $department): JsonResponse
    {
        $department->update($this->validatedData($request, $department));

        return response()->json($department->refresh()->loadCount('staff'));
    }

    public function destroy(Department $department): JsonResponse
    {
        if ($department->staff()->exists()) {
            return response()->json([
                'message' => 'This department cannot be deleted while staff are assigned to it.',
            ], 409);
        }

        try {
            DB::transaction(fn () => $department->delete());
        } catch (QueryException $exception) {
            if (! $this->isForeignKeyViolation($exception)) {
                throw $exception;
            }

            return response()->json([
                'message' => 'This department cannot be deleted while staff are assigned to it.',
            ], 409);
        }

        return response()->json(null, 204);
    }

    public function export(Request $request): StreamedResponse
    {
        $search = trim((string) $request->query('search', ''));
        $location = trim((string) $request->query('location', ''));
        $query = Department::query()->withCount('staff')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('department_name', 'like', "%{$search}%")
                        ->orWhere('location', 'like', "%{$search}%");
                    $query->orWhere('department_id', 'like', "%{$search}%");
                });
            })
            ->when($location !== '', fn ($query) => $query->where('location', $location))
            ->orderBy('department_name');

        return response()->streamDownload(function () use ($query): void {
            $stream = fopen('php://output', 'wb');
            if ($stream === false) {
                throw new \RuntimeException('Unable to open the CSV output stream.');
            }

            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, ['Department ID', 'Department', 'Location', 'Annual budget', 'Staff count']);
            $query->chunk(500, function ($departments) use ($stream): void {
                foreach ($departments as $department) {
                    fputcsv($stream, [
                        $department->department_id,
                        $this->safeCsvValue($department->department_name),
                        $this->safeCsvValue($department->location),
                        $department->annual_budget,
                        $department->staff_count,
                    ]);
                }
            });

            fclose($stream);
        }, 'departments-'.now()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=utf-8']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedData(Request $request, ?Department $department = null): array
    {
        return $request->validate([
            'department_id' => [
                $department ? 'prohibited' : 'required',
                'integer',
                'min:1',
                Rule::unique('departments', 'department_id'),
            ],
            'department_name' => ['required', 'string', 'max:100'],
            'location' => ['required', 'string', 'max:100'],
            'annual_budget' => ['required', 'numeric', 'min:0', 'max:999999999999.99'],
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
