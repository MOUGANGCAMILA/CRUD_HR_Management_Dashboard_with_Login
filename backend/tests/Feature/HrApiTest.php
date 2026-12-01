<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HrApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_and_department_apis_require_authentication(): void
    {
        $this->getJson('/api/staff')->assertUnauthorized();
        $this->getJson('/api/departments')->assertUnauthorized();
        $this->getJson('/api/dashboard/summary')->assertUnauthorized();
    }

    public function test_dashboard_summary_and_staff_filters_use_the_hr_schema(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $department = Department::create($this->departmentData(10, 'Engineering'));
        Staff::create($this->staffData(101, $department->department_id));
        Staff::create($this->staffData(102, null, [
            'first_name' => 'Morgan',
            'is_active' => false,
        ]));

        $this->getJson('/api/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('total_staff', 2)
            ->assertJsonPath('active_staff', 1)
            ->assertJsonPath('department_count', 1)
            ->assertJsonPath('unassigned_staff', 1);

        $this->getJson('/api/staff?search=Morgan&status=inactive')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.staff_id', 102);

        $this->getJson('/api/staff?search=10')
            ->assertOk()
            ->assertJsonPath('total', 2);
    }

    public function test_departments_can_be_created_updated_filtered_and_deleted(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));

        $this->postJson('/api/departments', $this->departmentData(11, 'People'))
            ->assertCreated()
            ->assertJsonPath('department_id', 11);

        $this->putJson('/api/departments/11', [
            'department_name' => 'People Operations',
            'location' => 'Austin',
            'annual_budget' => 100000,
        ])->assertOk()->assertJsonPath('department_name', 'People Operations');

        $this->getJson('/api/departments?search=Operations')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->getJson('/api/departments?search=1')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->deleteJson('/api/departments/11')->assertNoContent();
        $this->assertDatabaseMissing('departments', ['department_id' => 11]);
    }

    public function test_department_cannot_be_deleted_while_staff_are_assigned(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $department = Department::create($this->departmentData(12, 'Finance'));
        Staff::create($this->staffData(120, $department->department_id));

        $this->deleteJson("/api/departments/{$department->department_id}")
            ->assertConflict();
        $this->assertDatabaseHas('departments', ['department_id' => 12]);
    }

    public function test_staff_records_can_be_created_updated_and_deleted(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $department = Department::create($this->departmentData(20, 'People'));
        Staff::create($this->staffData(400, $department->department_id, [
            'first_name' => 'Casey',
            'job_title' => 'Director',
        ]));

        $this->postJson('/api/staff', $this->staffData(401, $department->department_id, [
            'manager_id' => 400,
        ]))->assertCreated()
            ->assertJsonPath('staff_id', 401)
            ->assertJsonPath('manager.staff_id', 400);

        $update = $this->staffData(401, $department->department_id, [
            'first_name' => 'Riley',
            'is_active' => false,
            'manager_id' => 400,
        ]);
        unset($update['staff_id']);

        $this->putJson('/api/staff/401', $update)
            ->assertOk()
            ->assertJsonPath('first_name', 'Riley')
            ->assertJsonPath('is_active', false);

        $this->deleteJson('/api/staff/400')->assertConflict();
        $this->deleteJson('/api/staff/401')->assertNoContent();
        $this->deleteJson('/api/staff/400')->assertNoContent();
    }

    public function test_staff_manager_lookup_excludes_the_current_staff_member(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Staff::create($this->staffData(201, null, [
            'first_name' => 'Alexandra',
            'last_name' => 'Morgan',
            'job_title' => 'Director',
        ]));
        Staff::create($this->staffData(202, null, [
            'first_name' => 'Alex',
            'last_name' => 'Morgan',
            'job_title' => 'Manager',
        ]));

        $this->getJson('/api/staff/managers?q=Alex&exclude=201')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.staff_id', 202);
    }

    public function test_staff_api_validates_manager_and_department_relationships(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));

        $this->postJson('/api/staff', [
            ...$this->staffData(301, null),
            'manager_id' => 301,
            'department_id' => 999,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['manager_id', 'department_id']);
    }

    public function test_login_uses_the_stateful_sanctum_session(): void
    {
        $user = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'hr@example.com',
            'password' => 'a-strong-password',
        ]);
        $headers = ['Origin' => 'http://localhost:3000'];

        $this->withHeaders($headers)
            ->postJson('/api/login', [
                'email' => 'hr@example.com',
                'password' => 'a-strong-password',
            ])
            ->assertOk()
            ->assertJsonPath('id', $user->id);

        $this->withHeaders($headers)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'hr@example.com');
    }

    public function test_authenticated_non_admins_cannot_access_hr_data(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/staff')->assertForbidden();
    }

    public function test_non_admin_users_cannot_log_in(): void
    {
        $user = User::factory()->create([
            'email' => 'employee@example.com',
            'password' => 'a-strong-password',
        ]);

        $this->withHeaders(['Origin' => 'http://localhost:3000'])
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'a-strong-password',
            ])->assertUnprocessable();
    }

    /**
     * @return array<string, int|string>
     */
    private function departmentData(int $id, string $name): array
    {
        return [
            'department_id' => $id,
            'department_name' => $name,
            'location' => 'Austin',
            'annual_budget' => 250000,
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function staffData(int $id, ?int $departmentId, array $overrides = []): array
    {
        return [
            'staff_id' => $id,
            'first_name' => 'Jordan',
            'last_name' => 'Taylor',
            'gender' => 'Non-binary',
            'is_transgender' => null,
            'department_id' => $departmentId,
            'job_title' => 'HR Generalist',
            'salary' => 72000,
            'hire_date' => '2024-01-15',
            'manager_id' => null,
            'is_active' => true,
            ...$overrides,
        ];
    }
}
