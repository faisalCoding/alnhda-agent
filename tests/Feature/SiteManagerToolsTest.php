<?php

use App\Ai\Agents\SiteManager;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Tools\Request as ToolRequest;
use Laravel\Mcp\Facades\Mcp;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Name('site_overview')]
#[Description('A snapshot of the site.')]
#[IsReadOnly]
class FakeOverviewTool extends Tool
{
    public function handle(Laravel\Mcp\Request $request): Response
    {
        return Response::json(['articles' => 12]);
    }
}

#[Name('create_article')]
#[Description('Publishes a new article.')]
#[IsDestructive]
class FakeCreateArticleTool extends Tool
{
    public function handle(Laravel\Mcp\Request $request): Response
    {
        return Response::json(['id' => 1]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['title' => $schema->string()->required()];
    }
}

#[Name('Fake Site Control')]
class FakeSiteServer extends Server
{
    protected array $tools = [FakeOverviewTool::class, FakeCreateArticleTool::class];
}

/**
 * Points the agent's MCP client at a stand-in for the site's server,
 * served by this app so the real protocol runs end to end.
 */
function serveFakeSite(object $test): void
{
    Mcp::web('fake-site-mcp', FakeSiteServer::class);
    config(['mcp.clients.site.url' => 'https://panel.example.test/fake-site-mcp', 'mcp.clients.site.token' => 'test-token']);

    Http::fake(['panel.example.test/*' => function (Request $request) use ($test) {
        $headers = collect($request->headers())->mapWithKeys(fn (array $values, string $name): array => ['HTTP_'.strtoupper(str_replace('-', '_', $name)) => $values[0]])->all();

        $response = $test->call('POST', '/fake-site-mcp', [], [], [], [...$headers, 'CONTENT_TYPE' => 'application/json'], $request->body());

        return Http::response($response->getContent(), $response->getStatusCode(), $response->headers->all());
    }]);
}

it('uses the site tools and asks before any that change the site', function () {
    serveFakeSite($this);

    $tools = collect((new SiteManager)->tools())->keyBy(fn ($tool) => $tool->name());

    expect($tools->keys()->sort()->values()->all())->toBe(['mcp_tools_create_article', 'mcp_tools_site_overview'])
        ->and($tools['mcp_tools_site_overview']->shouldRequestApproval(new ToolRequest([])))->toBeNull()
        ->and($tools['mcp_tools_create_article']->shouldRequestApproval(new ToolRequest(['title' => 'x'])))->not->toBeNull()
        ->and($tools['mcp_tools_site_overview']->handle(new ToolRequest([])))->toContain('"articles":12');

    Http::assertSent(fn (Request $request): bool => $request->hasHeader('Authorization', 'Bearer test-token'));
});

it('treats a tool the server does not mark read only as a change', function (array $annotations, bool $changes) {
    expect(SiteManager::changesTheSite($annotations))->toBe($changes);
})->with([
    'read only' => [['readOnlyHint' => true], false],
    'destructive' => [['destructiveHint' => true], true],
    'unmarked' => [[], true],
]);

it('still answers when the site cannot be reached', function () {
    config(['mcp.clients.site.url' => 'https://panel.example.test/mcp/site-control']);
    Http::fake(['panel.example.test/*' => Http::response('down', 503)]);

    expect(iterator_to_array((new SiteManager)->tools()))->toBe([]);
});

it('runs on the configured provider and model', function () {
    config(['ai.default' => 'gemini', 'ai.providers.gemini.model' => 'gemini-3.5-flash-lite']);

    $agent = new SiteManager;

    expect($agent->provider())->toBe('gemini')
        ->and($agent->model())->toBe('gemini-3.5-flash-lite')
        ->and((string) $agent->instructions())->toContain('كيان النهضة');
});
