<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web app
|--------------------------------------------------------------------------
|
| The chat page is the React Native app in mobile/, built for the browser
| with react-native-web into public/app. Every path that
| is not the API or Converse loads it, and it signs in by itself.
|
*/

Route::view('/', 'app')->name('app');
