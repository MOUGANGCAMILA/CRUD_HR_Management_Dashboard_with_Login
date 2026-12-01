<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class CreateHrAdminCommand extends Command
{
    protected $signature = 'hr:admin';

    protected $description = 'Create an account for the HR dashboard';

    public function handle(): int
    {
        $name = trim((string) $this->ask('Administrator name'));
        $email = trim((string) $this->ask('Administrator email'));

        if ($name === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $this->error('Enter a name and a valid email address.');

            return self::FAILURE;
        }

        if (User::query()->where('email', $email)->exists()) {
            $this->error('An account already exists for that email address.');

            return self::FAILURE;
        }

        $password = (string) $this->secret('Password (at least 12 characters)');
        $confirmation = (string) $this->secret('Confirm password');

        if (strlen($password) < 12 || ! hash_equals($password, $confirmation)) {
            $this->error('Passwords must match and contain at least 12 characters.');

            return self::FAILURE;
        }

        User::query()->create([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'is_hr_admin' => true,
        ]);

        $this->info("HR dashboard account created for {$email}.");

        return self::SUCCESS;
    }
}
