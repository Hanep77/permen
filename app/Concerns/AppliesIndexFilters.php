<?php

namespace App\Concerns;

use Illuminate\Database\Eloquent\Builder;

trait AppliesIndexFilters
{
    /**
     * @param  Builder<*>  $query
     * @param  list<string>  $columns
     */
    protected function applySearchFilter(Builder $query, ?string $search, array $columns): void
    {
        $search = trim((string) $search);

        if ($search === '') {
            return;
        }

        $query->where(function (Builder $query) use ($search, $columns): void {
            foreach ($columns as $column) {
                $query->orWhere($column, 'like', "%{$search}%");
            }
        });
    }

    /**
     * @param  Builder<*>  $query
     */
    protected function applyExactFilter(Builder $query, string $column, mixed $value): void
    {
        if ($value === null || $value === '') {
            return;
        }

        $query->where($column, $value);
    }

    /**
     * @param  Builder<*>  $query
     * @param  list<string>  $columns
     */
    protected function applyScopeFilter(Builder $query, ?string $scope, array $columns): void
    {
        if ($scope === 'all') {
            return;
        }

        $query->where(function (Builder $query) use ($columns): void {
            foreach ($columns as $column) {
                $query->whereNull($column);
            }
        });
    }
}
