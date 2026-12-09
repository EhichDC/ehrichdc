<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use SimplePie\SimplePie;

/**
 * Ersatz für awjudd/feed-reader: liefert ein initialisiertes SimplePie-Objekt, Cache 1 Stunde.
 */
class FeedReader
{
    public static function read($url)
    {
        $feed = new SimplePie();
        $feed->set_cache(Cache::store());
        $feed->set_cache_duration(3600);
        $feed->set_feed_url($url);
        $feed->init();
        $feed->handle_content_type();

        return $feed;
    }
}
