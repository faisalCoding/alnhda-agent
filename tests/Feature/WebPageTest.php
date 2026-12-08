<?php

it('serves the chat page in Arabic, right to left, and out of search engines', function () {
    $this->withoutVite();

    $this->get('/')
        ->assertOk()
        ->assertSee('<html lang="ar" dir="rtl">', false)
        ->assertSee('noindex, nofollow', false)
        ->assertSee('data-api="'.url('/api').'"', false);
});
