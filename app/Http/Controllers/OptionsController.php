<?php

namespace App\Http\Controllers;

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OptionsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        return response()->json([
            'projects' => Project::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'goals' => Goal::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'learningItems' => LearningItem::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
        ]);
    }
}
