<?php

use App\Ai\Agents\SiteManager;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

it('gives the web page a streamed chat', function () {
    Sanctum::actingAs(User::factory()->create());

    $chat = $this->getJson('/api/chat/web')->assertOk()->json();

    expect($chat)->toHaveKeys(['threadId', 'endpoint', 'streamEndpoint', 'messages'])
        ->and($chat['endpoint'])->toEndWith('/converse/site/web');
});

it('gives the phone a polled chat on its own connection', function () {
    Sanctum::actingAs(User::factory()->create());

    $chat = $this->getJson('/api/chat/mobile')->assertOk()->json();

    expect($chat['endpoint'])->toEndWith('/converse/site/mobile');
});

it('starts a new conversation when asked', function () {
    Sanctum::actingAs(User::factory()->create());

    $first = $this->getJson('/api/chat/web')->json('threadId');
    $fresh = $this->getJson('/api/chat/web?new=1')->json('threadId');

    expect($fresh)->not->toBe($first);
});

it('knows no other connection', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/chat/telegram')->assertNotFound();
});

it('keeps Converse closed to callers without a token', function () {
    $this->postJson('/converse/site/mobile', ['threadId' => (string) str()->uuid7()])->assertUnauthorized();
});

it('answers a message from the phone and keeps the reply for polling', function () {
    SiteManager::fake(['أهلًا، كيف أساعدك في الموقع؟']);
    config(['mcp.clients.site.url' => 'https://panel.example.test/mcp/site-control']);
    Http::fake(['panel.example.test/*' => Http::response('', 503)]);
    Sanctum::actingAs(User::factory()->create());

    $chat = $this->getJson('/api/chat/mobile')->json();

    $this->postJson('/converse/site/mobile', [
        'threadId' => $chat['threadId'],
        'messages' => [['id' => (string) str()->uuid7(), 'role' => 'user', 'content' => 'مرحبا']],
    ])->assertAccepted();

    SiteManager::assertPrompted(fn ($prompt): bool => $prompt->contains('مرحبا'));

    $stream = $this->get('/converse/site/mobile/'.$chat['threadId'].'/stream?offset=0', ['Accept' => 'text/event-stream']);

    $stream->assertOk();

    $reply = collect(explode("\n", $stream->streamedContent()))
        ->filter(fn (string $line): bool => str_starts_with($line, 'data: '))
        ->map(fn (string $line): array => json_decode(substr($line, 6), true))
        ->filter(fn (?array $event): bool => ($event['type'] ?? null) === 'TEXT_MESSAGE_CONTENT')
        ->pluck('delta')
        ->implode('');

    expect($reply)->toContain('أهلًا، كيف أساعدك في الموقع؟');
});
