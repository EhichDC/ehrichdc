<?php
/**
 * Created by PhpStorm.
 * User: amer
 * Date: 09.01.18
 * Time: 11:04
 */

namespace App\Services;


use Illuminate\Pagination\Paginator;
use Illuminate\Support\Collection;

class Pagination extends Paginator
{
    /**
     * Total count of all items before slicing (used for last_page).
     */
    protected $total = 0;

    /**
     * Override parent's setItems (in Laravel 5.2 this was checkForMorePages,
     * called from the constructor). The parent always slices from index 0,
     * so the paginator would always return the first items.
     *
     * @return void
     */
    protected function setItems($items)
    {
        $this->items = $items instanceof Collection ? $items : Collection::make($items);
        $this->hasMore = count($this->items) > ($this->perPage * $this->currentPage());
        $this->total = count($this->items);
        $this->items = $this->items->slice($this->firstItem() - 1, $this->perPage);
    }
    public function   toArray()
{
    return [
        'per_page' => $this->perPage(), 'current_page' => $this->currentPage(),
        'next_page_url' => $this->nextPageUrl(), 'prev_page_url' => $this->previousPageUrl(),
        'from' => $this->firstItem(), 'to' => $this->lastItem(),
        'data' => $this->items->toArray(),
        'last_page'=>ceil($this->total/$this->perPage)
    ];
}
}