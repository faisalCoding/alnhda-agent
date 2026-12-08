<?php

use App\Ai\Agents\SiteManager;

it('answers in Arabic as the site assistant', function () {
    expect(SiteManager::class)
        ->prompt('من أنت باختصار؟')
        ->toBeCorrect(expected: 'A short Arabic answer saying it is the assistant that helps the Kayan Alnahda team manage their website.');
});
