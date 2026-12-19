<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmployeeApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create(['is_hr_admin' => true]));
    }

    public function test_employees_can_be_listed_and_created(): void
    {
        Employee::create([
            ...$this->validEmployee(),
            'email' => 'avery@example.com',
            'first_name' => 'Avery',
            'last_name' => 'Chen',
        ]);

        $this->getJson('/api/employees')
            ->assertOk()
            ->assertJsonCount(1);

        $this->postJson('/api/employees', $this->validEmployee())
            ->assertCreated()
            ->assertJsonPath('email', 'jordan@example.com');

        $this->assertDatabaseCount('employees', 2);
    }

    public function test_an_employee_can_be_updated_and_deleted(): void
    {
        $employee = Employee::create([
            ...$this->validEmployee(),
            'first_name' => 'Jordan',
            'last_name' => 'Taylor',
            'email' => 'jordan@example.com',
        ]);

        $this->getJson("/api/employees/{$employee->id}")
            ->assertOk()
            ->assertJsonPath('email', 'jordan@example.com');

        $this->putJson("/api/employees/{$employee->id}", [
            ...$this->validEmployee(),
            'email' => $employee->email,
            'job_title' => 'People Operations Manager',
        ])->assertOk()->assertJsonPath('job_title', 'People Operations Manager');

        $this->deleteJson("/api/employees/{$employee->id}")->assertNoContent();

        $this->assertDatabaseMissing('employees', ['id' => $employee->id]);
    }

    public function test_employee_input_is_validated(): void
    {
        $this->postJson('/api/employees', [
            ...$this->validEmployee(),
            'email' => 'not-an-email',
            'salary' => -1,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'salary']);
    }

    public function test_employee_email_must_be_unique(): void
    {
        Employee::create($this->validEmployee());

        $this->postJson('/api/employees', $this->validEmployee())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_api_allows_the_configured_frontend_origin(): void
    {
        $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Access-Control-Request-Method' => 'GET',
        ])->options('/api/employees')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
    }

    /**
     * @return array<string, string|int>
     */
    private function validEmployee(): array
    {
        return [
            'first_name' => 'Jordan',
            'last_name' => 'Taylor',
            'email' => 'jordan@example.com',
            'phone' => '+1 555 0100',
            'department' => 'People',
            'job_title' => 'HR Generalist',
            'employment_status' => 'active',
            'hire_date' => '2024-01-15',
            'salary' => 72000,
        ];
    }
}
