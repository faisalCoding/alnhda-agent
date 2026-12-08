<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('creates a team member', function () {
    $this->artisan('agent:user', ['email' => 'Faisal@Example.com', '--name' => 'فيصل', '--password' => 'a-long-password'])
        ->assertSuccessful();

    $user = User::query()->sole();

    expect($user->email)->toBe('faisal@example.com')
        ->and($user->name)->toBe('فيصل')
        ->and(Hash::check('a-long-password', $user->password))->toBeTrue();
});

it('resets a password and signs the member out everywhere', function () {
    $user = User::factory()->create(['email' => 'faisal@example.com']);
    $user->createToken('android');

    $this->artisan('agent:user', ['email' => 'faisal@example.com', '--password' => 'another-long-one'])->assertSuccessful();

    expect(Hash::check('another-long-one', $user->fresh()->password))->toBeTrue()
        ->and($user->tokens()->count())->toBe(0)
        ->and(User::query()->count())->toBe(1);
});

it('refuses a short password', function () {
    $this->artisan('agent:user', ['email' => 'faisal@example.com', '--password' => 'short'])->assertFailed();

    expect(User::query()->count())->toBe(0);
});
