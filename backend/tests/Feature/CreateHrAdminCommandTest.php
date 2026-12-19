<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CreateHrAdminCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_hr_admin_with_a_hashed_password(): void
    {
        $this->artisan('hr:admin')
            ->expectsQuestion('Administrator name', 'HR Administrator')
            ->expectsQuestion('Administrator email', 'admin@example.com')
            ->expectsQuestion('Password (at least 12 characters)', 'a-strong-password')
            ->expectsQuestion('Confirm password', 'a-strong-password')
            ->expectsOutput('HR dashboard account created for admin@example.com.')
            ->assertExitCode(0);

        $user = User::query()->where('email', 'admin@example.com')->firstOrFail();
        $this->assertTrue($user->is_hr_admin);
        $this->assertTrue(Hash::check('a-strong-password', $user->getAuthPassword()));
    }

    public function test_it_rejects_an_empty_name_or_invalid_email(): void
    {
        $this->artisan('hr:admin')
            ->expectsQuestion('Administrator name', ' ')
            ->expectsQuestion('Administrator email', 'not-an-email')
            ->expectsOutput('Enter a name and a valid email address.')
            ->assertExitCode(1);

        $this->assertDatabaseCount('users', 0);
    }

    public function test_it_rejects_an_existing_email_address(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->artisan('hr:admin')
            ->expectsQuestion('Administrator name', 'Another Admin')
            ->expectsQuestion('Administrator email', 'taken@example.com')
            ->expectsOutput('An account already exists for that email address.')
            ->assertExitCode(1);
    }

    public function test_it_rejects_short_or_mismatched_passwords(): void
    {
        $this->artisan('hr:admin')
            ->expectsQuestion('Administrator name', 'HR Administrator')
            ->expectsQuestion('Administrator email', 'short@example.com')
            ->expectsQuestion('Password (at least 12 characters)', 'short')
            ->expectsQuestion('Confirm password', 'short')
            ->expectsOutput('Passwords must match and contain at least 12 characters.')
            ->assertExitCode(1);

        $this->artisan('hr:admin')
            ->expectsQuestion('Administrator name', 'HR Administrator')
            ->expectsQuestion('Administrator email', 'mismatch@example.com')
            ->expectsQuestion('Password (at least 12 characters)', 'a-strong-password')
            ->expectsQuestion('Confirm password', 'a-different-password')
            ->expectsOutput('Passwords must match and contain at least 12 characters.')
            ->assertExitCode(1);

        $this->assertDatabaseCount('users', 0);
    }
}
