<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Staff;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'total_staff' => Staff::query()->count(),
            'active_staff' => Staff::query()->where('is_active', true)->count(),
            'department_count' => Department::query()->count(),
            'annual_payroll' => (float) Staff::query()->sum('salary'),
            'unassigned_staff' => Staff::query()->whereNull('department_id')->count(),
            'new_hires_this_year' => Staff::query()->whereYear('hire_date', now()->year)->count(),
        ]);
    }
}
