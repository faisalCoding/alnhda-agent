<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web app
|--------------------------------------------------------------------------
|
| The chat page is a small React app built into public/app. Every path that
| is not the API or Converse loads it, and it signs in by itself.
|
*/

Route::view('/', 'app')->name('app');
