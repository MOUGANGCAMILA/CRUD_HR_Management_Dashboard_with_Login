<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword as ResetPasswordNotification;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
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

    public function test_department_details_location_filter_and_pagination_are_integrated(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Department::create($this->departmentData(10, 'Engineering'));
        Department::create(array_replace($this->departmentData(20, 'Finance'), ['location' => 'Boston']));

        $this->getJson('/api/departments?location=Boston&per_page=0')
            ->assertOk()
            ->assertJsonPath('per_page', 1)
            ->assertJsonPath('data.0.department_id', 20)
            ->assertJsonPath('locations', ['Austin', 'Boston']);

        $this->getJson('/api/departments/20')
            ->assertOk()
            ->assertJsonPath('department_name', 'Finance')
            ->assertJsonPath('staff_count', 0);
    }

    public function test_department_export_applies_filters_and_sanitizes_spreadsheet_values(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Department::create(array_replace($this->departmentData(10, '=2+2'), ['location' => '@Remote']));
        Department::create($this->departmentData(20, 'Finance'));

        $response = $this->get('/api/departments/export?search=2%2B2&location=%40Remote');

        $response->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=utf-8');
        $csv = $response->streamedContent();

        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $this->assertStringContainsString("'=2+2", $csv);
        $this->assertStringContainsString("'@Remote", $csv);
        $this->assertStringNotContainsString('Finance', $csv);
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

    public function test_staff_details_gender_and_manager_lookup_options_are_integrated(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $manager = Staff::create($this->staffData(210, null, [
            'first_name' => 'Morgan',
            'last_name' => 'Chen',
            'job_title' => 'Director',
            'gender' => 'Woman',
        ]));
        Staff::create($this->staffData(211, null, [
            'first_name' => 'Taylor',
            'last_name' => 'Morgan',
            'gender' => 'Man',
            'manager_id' => $manager->staff_id,
        ]));

        $this->getJson('/api/staff/211')
            ->assertOk()
            ->assertJsonPath('staff_id', 211)
            ->assertJsonPath('manager.staff_id', 210);

        $this->getJson('/api/staff/genders')
            ->assertOk()
            ->assertExactJson(['Man', 'Woman']);

        $this->getJson('/api/staff/managers?id=210')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.staff_id', 210);

        $this->getJson('/api/staff/managers?id=210&exclude=210')
            ->assertOk()
            ->assertExactJson([]);

        $this->getJson('/api/staff/managers?q=M')
            ->assertOk()
            ->assertExactJson([]);

        $this->getJson('/api/staff?search=not-a-match&department_id=999&gender=Other&status=unknown')
            ->assertOk()
            ->assertJsonPath('total', 0);

        $this->getJson('/api/staff?status=unknown')
            ->assertOk()
            ->assertJsonPath('total', 2);
    }

    public function test_staff_department_search_and_filtered_csv_export_are_integrated(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $department = Department::create($this->departmentData(30, 'Finance'));
        $manager = Staff::create($this->staffData(310, $department->department_id, [
            'first_name' => '=Manager',
            'job_title' => '+Director',
        ]));
        Staff::create($this->staffData(311, $department->department_id, [
            'first_name' => 'Casey',
            'gender' => '-Non-binary',
            'manager_id' => $manager->staff_id,
            'is_transgender' => false,
            'is_active' => false,
        ]));
        Staff::create($this->staffData(312, $department->department_id, [
            'is_transgender' => true,
        ]));

        $this->getJson('/api/staff?search=Finance&department_id=30&gender=-Non-binary&status=inactive')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.staff_id', 311);

        $response = $this->get('/api/staff/export?search=Finance&department_id=30');

        $response->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=utf-8');
        $csv = $response->streamedContent();

        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $this->assertStringContainsString("'=Manager", $csv);
        $this->assertStringContainsString("'+Director", $csv);
        $this->assertStringContainsString("'-Non-binary", $csv);
        $this->assertStringContainsString('Not specified', $csv);
        $this->assertStringContainsString('Yes', $csv);
        $this->assertStringContainsString('No', $csv);
        $this->assertStringContainsString('Inactive', $csv);
        $this->assertStringContainsString('Active', $csv);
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

    public function test_staff_update_rejects_self_as_manager(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Staff::create($this->staffData(320, null));

        $update = $this->staffData(320, null, ['manager_id' => 320]);
        unset($update['staff_id']);

        $this->putJson('/api/staff/320', $update)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['manager_id']);
    }

    public function test_foreign_key_delete_race_returns_a_conflict_response(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Department::create($this->departmentData(40, 'Operations'));
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER reject_department_delete
            BEFORE DELETE ON departments
            BEGIN
                SELECT RAISE(FAIL, 'FOREIGN KEY constraint failed');
            END
        SQL);

        $this->deleteJson('/api/departments/40')->assertConflict();
    }

    public function test_staff_delete_race_returns_a_conflict_response(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Staff::create($this->staffData(410, null));
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER reject_staff_delete
            BEFORE DELETE ON staff
            BEGIN
                SELECT RAISE(FAIL, 'FOREIGN KEY constraint failed');
            END
        SQL);

        $this->deleteJson('/api/staff/410')->assertConflict();
    }

    public function test_department_delete_rethrows_unrelated_database_errors(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Department::create($this->departmentData(50, 'Operations'));
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER reject_department_delete
            BEFORE DELETE ON departments
            BEGIN
                SELECT missing_sqlite_function();
            END
        SQL);

        $this->withoutExceptionHandling();
        $this->expectException(QueryException::class);
        $this->deleteJson('/api/departments/50');
    }

    public function test_staff_delete_rethrows_unrelated_database_errors(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        Staff::create($this->staffData(510, null));
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER reject_staff_delete
            BEFORE DELETE ON staff
            BEGIN
                SELECT missing_sqlite_function();
            END
        SQL);

        $this->withoutExceptionHandling();
        $this->expectException(QueryException::class);
        $this->deleteJson('/api/staff/510');
    }

    public function test_csv_exports_report_when_the_output_stream_cannot_be_opened(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
        $this->withoutExceptionHandling();

        $this->assertTrue(stream_wrapper_unregister('php'));
        $outputBufferLevel = ob_get_level();
        set_error_handler(static fn (): bool => true);

        try {
            foreach (['/api/departments/export', '/api/staff/export'] as $url) {
                try {
                    $this->get($url)->streamedContent();
                    $this->fail("Expected {$url} to report an output stream error.");
                } catch (\RuntimeException $exception) {
                    $this->assertSame('Unable to open the CSV output stream.', $exception->getMessage());
                }
            }
        } finally {
            while (ob_get_level() > $outputBufferLevel) {
                ob_end_clean();
            }
            stream_wrapper_restore('php');
            restore_error_handler();
        }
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

    public function test_login_rejects_invalid_credentials_and_logout_ends_the_session(): void
    {
        $user = User::factory()->create([
            'is_hr_admin' => true,
            'email' => 'logout@example.com',
            'password' => 'a-strong-password',
        ]);
        $headers = ['Origin' => 'http://localhost:3000'];

        $this->withHeaders($headers)
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'incorrect-password',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->withHeaders($headers)
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'a-strong-password',
            ])->assertOk();

        $this->withHeaders($headers)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', $user->email);

        $this->withHeaders($headers)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertExactJson(['message' => 'Logged out.']);

        $this->assertGuest('web');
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

    public function test_password_reset_rejects_non_admin_accounts(): void
    {
        $user = User::factory()->create(['is_hr_admin' => false]);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/password/reset', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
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
