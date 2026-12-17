<?php

namespace App\Concerns;

use Carbon\CarbonInterface;
use Illuminate\Support\Str;

trait CascadesSoftDeletes
{
    /**
     * @return list<string>
     */
    protected function cascadeDeleteRelations(): array
    {
        return [];
    }

    public function deleteWithChildren(): void
    {
        $this->cascadeSoftDelete($this->freshTimestamp(), (string) Str::uuid());
    }

    public function cascadeSoftDelete(CarbonInterface $timestamp, string $batch): void
    {
        if ($this->trashed()) {
            return;
        }

        $this->deleted_at = $timestamp;
        $this->deleted_batch = $batch;
        $this->saveQuietly();

        foreach ($this->cascadeDeleteRelations() as $relation) {
            $children = $this->{$relation}()->get();

            foreach ($children as $child) {
                $child->cascadeSoftDelete($timestamp, $batch);
            }
        }
    }

    public function restoreWithChildren(): void
    {
        if (! $this->trashed()) {
            return;
        }

        $batch = $this->deleted_batch;

        $this->restore();
        $this->deleted_batch = null;
        $this->saveQuietly();

        if (! is_string($batch)) {
            return;
        }

        foreach ($this->cascadeDeleteRelations() as $relation) {
            $children = $this->{$relation}()
                ->withTrashed()
                ->where('deleted_batch', $batch)
                ->get();

            foreach ($children as $child) {
                $child->restoreWithChildren();
            }
        }
    }
}
