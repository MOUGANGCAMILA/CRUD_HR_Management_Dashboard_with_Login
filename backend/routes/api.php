<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\StaffController;
use Illuminate\Support\Facades\Route;

Route::post('login', [AuthController::class, 'login'])->middleware('throttle:6,1');
Route::post('password/forgot', [AuthController::class, 'sendPasswordResetLink'])->middleware('throttle:5,1');
Route::post('password/reset', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');

Route::middleware(['auth:sanctum', 'hr.admin'])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('password', [AuthController::class, 'updatePassword']);
    Route::get('me', [AuthController::class, 'user']);
    Route::get('user', [AuthController::class, 'user']);
    Route::get('dashboard/summary', [DashboardController::class, 'summary']);

    Route::get('departments/export', [DepartmentController::class, 'export']);
    Route::apiResource('departments', DepartmentController::class);

    Route::get('staff/genders', [StaffController::class, 'genders']);
    Route::get('staff/managers', [StaffController::class, 'managers']);
    Route::get('staff/export', [StaffController::class, 'export']);
    Route::apiResource('staff', StaffController::class);

    Route::apiResource('employees', EmployeeController::class);
});
