<?php

namespace App\Http\Controllers;

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Resource;
use App\Models\Todo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $query = $request->string('q')->trim()->toString();
        $userId = $request->user()->id;
        $groups = [];

        if (mb_strlen($query) >= 2) {
            $term = '%'.$query.'%';

            $groups = [
                [
                    'key' => 'goals',
                    'label' => 'Goals',
                    'items' => $this->mapResults(
                        Goal::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Goal $goal): array => [
                            'excerpt' => $this->snippet($goal->description),
                            'meta' => $goal->status->label(),
                        ]
                    ),
                ],
                [
                    'key' => 'projects',
                    'label' => 'Projects',
                    'items' => $this->mapResults(
                        Project::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Project $project): array => [
                            'excerpt' => $this->snippet($project->description),
                            'meta' => $project->status->label(),
                        ]
                    ),
                ],
                [
                    'key' => 'todos',
                    'label' => 'Todos',
                    'items' => $this->mapResults(
                        Todo::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Todo $todo): array => [
                            'excerpt' => $this->snippet($todo->description),
                            'meta' => $todo->status->label(),
                        ]
                    ),
                ],
                [
                    'key' => 'learning_items',
                    'label' => 'Learning Items',
                    'items' => $this->mapResults(
                        LearningItem::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (LearningItem $item): array => [
                            'excerpt' => $this->snippet($item->description),
                            'meta' => $item->type->label(),
                        ]
                    ),
                ],
                [
                    'key' => 'notes',
                    'label' => 'Notes',
                    'items' => $this->mapResults(
                        Note::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('content', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Note $note): array => [
                            'excerpt' => $this->snippet($note->content),
                            'meta' => null,
                        ]
                    ),
                ],
                [
                    'key' => 'resources',
                    'label' => 'Resources',
                    'items' => $this->mapResults(
                        Resource::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term)->orWhere('url', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Resource $resource): array => [
                            'excerpt' => $this->snippet($resource->description),
                            'meta' => $resource->type->label(),
                        ]
                    ),
                ],
                [
                    'key' => 'opportunities',
                    'label' => 'Opportunities',
                    'items' => $this->mapResults(
                        Opportunity::where('user_id', $userId)
                            ->where(fn (Builder $q) => $q->where('title', 'like', $term)->orWhere('description', 'like', $term)->orWhere('source', 'like', $term)->orWhere('next_action', 'like', $term))
                            ->latest()
                            ->limit(5)
                            ->get(),
                        fn (Opportunity $opportunity): array => [
                            'excerpt' => $this->snippet($opportunity->description),
                            'meta' => $opportunity->status->label(),
                        ]
                    ),
                ],
            ];
        }

        return Inertia::render('search/index', [
            'query' => $query,
            'groups' => $groups,
        ]);
    }

    /**
     * @param  iterable<int, mixed>  $models
     * @param  callable(mixed): array{excerpt: string, meta: string|null}  $presenter
     * @return list<array{id: int, title: string, excerpt: string, meta: string|null}>
     */
    private function mapResults(iterable $models, callable $presenter): array
    {
        $results = [];

        foreach ($models as $model) {
            $results[] = [
                'id' => $model->id,
                'title' => $model->title,
                ...$presenter($model),
            ];
        }

        return $results;
    }

    private function snippet(?string $text): string
    {
        return Str::limit(Str::squish((string) $text), 140);
    }
}
