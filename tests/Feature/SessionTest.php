<?php

use App\Models\User;

it('signs a team member in with a token for the device', function () {
    $user = User::factory()->create(['email' => 'faisal@example.com', 'password' => 'correct-horse-battery']);

    $response = $this->postJson('/api/login', [
        'email' => 'faisal@example.com',
        'password' => 'correct-horse-battery',
        'device_name' => 'android',
    ])->assertCreated()->assertJsonPath('user.email', 'faisal@example.com');

    expect($response->json('token'))->toBeString()
        ->and($user->tokens()->pluck('name')->all())->toBe(['android']);

    $this->withToken($response->json('token'))->getJson('/api/me')->assertOk()->assertJsonPath('user.id', $user->id);
});

it('replaces the token of a device that signs in again', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery']);
    $credentials = ['email' => $user->email, 'password' => 'correct-horse-battery', 'device_name' => 'web'];

    $this->postJson('/api/login', $credentials)->assertCreated();
    $this->postJson('/api/login', $credentials)->assertCreated();

    expect($user->tokens()->count())->toBe(1);
});

it('refuses a wrong password in Arabic', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery']);

    $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong', 'device_name' => 'web'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.']);

    expect($user->tokens()->count())->toBe(0);
});

it('signs out only the device that asks', function () {
    $user = User::factory()->create();
    $phone = $user->createToken('android')->plainTextToken;
    $user->createToken('web');

    $this->withToken($phone)->postJson('/api/logout')->assertOk();

    expect($user->tokens()->pluck('name')->all())->toBe(['web']);
});

it('keeps the API from callers without a token', function () {
    $this->getJson('/api/me')->assertUnauthorized();
    $this->getJson('/api/chat/web')->assertUnauthorized();
});
