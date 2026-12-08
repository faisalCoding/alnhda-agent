<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

use function Laravel\Prompts\password;

class CreateAgentUser extends Command
{
    protected $signature = 'agent:user {email : The team member\'s email}
                            {--name= : Their name, shown in the app}
                            {--password= : Their password; asked for when left out}';

    protected $description = 'Create a team member who may use the site agent, or reset their password';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));

        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $this->components->error('That is not an email address.');

            return self::FAILURE;
        }

        $password = (string) ($this->option('password') ?? password('Password', required: true));

        if (mb_strlen($password) < 10) {
            $this->components->error('Use a password of at least 10 characters.');

            return self::FAILURE;
        }

        $user = User::query()->firstOrNew(['email' => $email]);
        $user->name = (string) ($this->option('name') ?: ($user->name ?? strstr($email, '@', true)));
        $user->password = $password;
        $user->save();

        // A new password signs the member out everywhere.
        $user->tokens()->delete();

        $this->components->info(($user->wasRecentlyCreated ? 'Created' : 'Updated')." {$user->email}.");

        return self::SUCCESS;
    }
}
