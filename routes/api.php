<?php

use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\SessionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| App API
|--------------------------------------------------------------------------
|
| Used by the web page and the Android app alike: sign in for a token, then
| fetch the chat the token's owner is in. Messages themselves go through
| Converse's own routes (/converse/site/{web|mobile}).
|
*/

Route::post('login', [SessionController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('api.login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [SessionController::class, 'show'])->name('api.me');
    Route::post('logout', [SessionController::class, 'destroy'])->name('api.logout');
    Route::get('chat/{connection}', ChatController::class)
        ->whereIn('connection', ['web', 'mobile'])
        ->name('api.chat');
});
