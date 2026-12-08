<?php

use App\Ai\Agents\SiteManager;
use Laravel\Converse\Facades\Converse;

Converse::agent('site', SiteManager::class)
    ->connections(['web', 'mobile']);
