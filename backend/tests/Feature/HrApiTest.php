<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword as ResetPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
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

        $departmentInput = $this->departmentData(11, 'People');
        $this->postJson('/api/departments', $departmentInput)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['department_id']);

        unset($departmentInput['department_id']);
        $this->postJson('/api/departments', $departmentInput)
            ->assertCreated()
            ->assertJsonPath('department_id', 1);

        $this->putJson('/api/departments/1', [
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

        $this->deleteJson('/api/departments/1')->assertNoContent();
        $this->assertDatabaseMissing('departments', ['department_id' => 1]);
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

    public function test_departments_are_listed_in_id_order(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Department::create($this->departmentData(20, 'Accounting'));
        Department::create($this->departmentData(10, 'Zoology'));

        $this->getJson('/api/departments')
            ->assertOk()
            ->assertJsonPath('data.0.department_id', 10)
            ->assertJsonPath('data.1.department_id', 20);
    }

    public function test_staff_records_can_be_created_updated_and_deleted(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $department = Department::create($this->departmentData(20, 'People'));
        Staff::create($this->staffData(400, $department->department_id, [
            'first_name' => 'Casey',
            'job_title' => 'Director',
        ]));

        $staffInput = $this->staffData(401, $department->department_id, [
            'manager_id' => 400,
        ]);
        $this->postJson('/api/staff', $staffInput)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['staff_id']);

        unset($staffInput['staff_id']);
        $this->postJson('/api/staff', $staffInput)->assertCreated()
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
            ->assertJsonValidationErrors(['staff_id', 'manager_id', 'department_id']);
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

    public function test_hr_admin_can_change_password_after_verifying_current_password(): void
    {
        $user = User::factory()->create([
            'is_hr_admin' => true,
            'password' => 'current-password',
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/password', [
            'current_password' => 'incorrect-password',
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->postJson('/api/password', [
            'current_password' => 'current-password',
            'password' => 'new-secure-password',
            'password_confirmation' => 'different-secure-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->postJson('/api/password', [
            'current_password' => 'current-password',
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ])->assertOk();

        $updatedPassword = $user->fresh()->getAuthPassword();
        $this->assertTrue(Hash::check('new-secure-password', $updatedPassword));
        $this->assertFalse(Hash::check('current-password', $updatedPassword));
    }

    public function test_password_reset_requests_are_generic_and_only_email_hr_admins(): void
    {
        Notification::fake();
        $admin = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'admin@example.com',
        ]);
        $employee = User::factory()->create([
            'is_hr_admin' => false,
            'email' => 'employee@example.com',
        ]);
        $message = 'If that email belongs to an HR administrator, a password reset link has been sent.';

        $this->postJson('/api/password/forgot', ['email' => $admin->email])
            ->assertOk()
            ->assertExactJson(['message' => $message]);
        $this->postJson('/api/password/forgot', ['email' => $employee->email])
            ->assertOk()
            ->assertExactJson(['message' => $message]);
        $this->postJson('/api/password/forgot', ['email' => 'unknown@example.com'])
            ->assertOk()
            ->assertExactJson(['message' => $message]);

        Notification::assertSentTo(
            $admin,
            ResetPasswordNotification::class,
            function (ResetPasswordNotification $notification) use ($admin): bool {
                $resetUrl = $notification->toMail($admin)->actionUrl;

                return str_starts_with($resetUrl, config('app.frontend_url').'/en/reset-password?')
                    && str_contains($resetUrl, 'token=')
                    && str_contains($resetUrl, 'email=admin%40example.com');
            },
        );
        Notification::assertNotSentTo($employee, ResetPasswordNotification::class);
    }

    public function test_password_reset_links_rotate_and_expire_after_one_hour(): void
    {
        Notification::fake();
        $user = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'rotate@example.com',
        ]);

        $this->postJson('/api/password/forgot', ['email' => $user->email])->assertOk();
        $firstToken = Notification::sent($user, ResetPasswordNotification::class)
            ->first()
            ->token;

        $this->postJson('/api/password/forgot', ['email' => $user->email])->assertOk();
        $notifications = Notification::sent($user, ResetPasswordNotification::class);
        $this->assertCount(2, $notifications);
        $currentToken = $notifications->last()->token;
        $this->assertNotSame($firstToken, $currentToken);

        $credentials = [
            'email' => $user->email,
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ];

        $this->postJson('/api/password/reset', [
            ...$credentials,
            'token' => $firstToken,
        ])->assertUnprocessable();
        $this->postJson('/api/password/reset', [
            ...$credentials,
            'token' => $currentToken,
        ])->assertOk();
        $this->postJson('/api/password/reset', [
            ...$credentials,
            'token' => $currentToken,
        ])->assertUnprocessable();

        $expiringUser = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'expiring@example.com',
        ]);
        $expiringToken = Password::broker()->createToken($expiringUser);

        Carbon::setTestNow(now()->addMinutes(61));
        try {
            $this->postJson('/api/password/reset', [
                'email' => $expiringUser->email,
                'token' => $expiringToken,
                'password' => 'another-secure-password',
                'password_confirmation' => 'another-secure-password',
            ])->assertUnprocessable();
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_password_reset_requires_a_valid_token_and_changes_the_password(): void
    {
        $user = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'reset@example.com',
            'password' => 'old-password',
        ]);
        $token = Password::broker()->createToken($user);
        $credentials = [
            'email' => $user->email,
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ];
        $headers = ['Origin' => 'http://localhost:3000'];

        $this->withHeaders($headers)
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'old-password',
            ])->assertOk();

        $this->withHeaders($headers)->postJson('/api/password/reset', [
            ...$credentials,
            'token' => 'invalid-token',
        ])->assertUnprocessable();
        $this->assertTrue(Hash::check('old-password', $user->fresh()->getAuthPassword()));

        $this->withHeaders($headers)->postJson('/api/password/reset', [
            ...$credentials,
            'token' => $token,
        ])->assertOk();

        $this->withHeaders($headers)
            ->getJson('/api/me')
            ->assertUnauthorized();

        $updatedPassword = $user->fresh()->getAuthPassword();
        $this->assertTrue(Hash::check('new-secure-password', $updatedPassword));
        $this->assertFalse(Hash::check('old-password', $updatedPassword));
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
