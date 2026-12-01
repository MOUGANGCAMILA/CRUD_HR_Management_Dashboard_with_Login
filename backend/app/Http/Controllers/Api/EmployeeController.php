<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Employee::query()->orderBy('last_name')->orderBy('first_name')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $employee = Employee::create($this->validatedData($request));

        return response()->json($employee, 201);
    }

    public function show(Employee $employee): JsonResponse
    {
        return response()->json($employee);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $employee->update($this->validatedData($request, $employee));

        return response()->json($employee->refresh());
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $employee->delete();

        return response()->json(null, 204);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedData(Request $request, ?Employee $employee = null): array
    {
        $emailRules = ['required', 'email', 'max:255'];
        $emailRules[] = $employee
            ? Rule::unique('employees', 'email')->ignore($employee->id)
            : Rule::unique('employees', 'email');

        return $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => $emailRules,
            'phone' => ['nullable', 'string', 'max:30'],
            'department' => ['required', 'string', 'max:100'],
            'job_title' => ['required', 'string', 'max:100'],
            'employment_status' => ['required', Rule::in(['active', 'on_leave', 'inactive'])],
            'hire_date' => ['required', 'date'],
            'salary' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
        ]);
    }
}
