<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Converse\Facades\Converse;

class ChatController
{
    /**
     * The conversation the signed in user is in, as Converse's chat hook
     * expects it: thread, endpoints and recent messages. `?new=1` starts a
     * fresh conversation.
     *
     * The web page reads replies as a stream; the Android app polls, since
     * React Native's fetch cannot read a response body as it arrives.
     */
    public function __invoke(Request $request, string $connection): JsonResponse
    {
        return response()->json(Converse::chat('site', new: $request->boolean('new'), connection: $connection));
    }
}
