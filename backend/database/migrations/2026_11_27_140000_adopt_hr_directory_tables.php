<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('departments')) {
            Schema::create('departments', function (Blueprint $table) {
                $table->integer('department_id', true);
                if (DB::connection()->getDriverName() !== 'sqlite') {
                    $table->primary('department_id');
                }
                $table->string('department_name', 100);
                $table->string('location', 100);
                $table->decimal('annual_budget', 14, 2);
            });
        }

        if (! Schema::hasTable('staff')) {
            Schema::create('staff', function (Blueprint $table) {
                $table->integer('staff_id', true);
                if (DB::connection()->getDriverName() !== 'sqlite') {
                    $table->primary('staff_id');
                }
                $table->string('first_name', 50);
                $table->string('last_name', 50);
                $table->string('gender', 20);
                $table->boolean('is_transgender')->nullable();
                $table->integer('department_id')->nullable();
                $table->string('job_title', 100);
                $table->decimal('salary', 10, 2);
                $table->date('hire_date');
                $table->integer('manager_id')->nullable();
                $table->boolean('is_active');

                $table->foreign('department_id', 'fk_staff_department')
                    ->references('department_id')->on('departments');
                $table->foreign('manager_id', 'fk_staff_manager')
                    ->references('staff_id')->on('staff');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('staff') && ! DB::table('staff')->exists()) {
            Schema::drop('staff');
        }

        if (
            Schema::hasTable('departments')
            && (! Schema::hasTable('staff') || ! DB::table('staff')->exists())
            && ! DB::table('departments')->exists()
        ) {
            Schema::drop('departments');
        }
    }
};
