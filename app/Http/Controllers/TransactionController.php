<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Enums\TransactionType;
use App\Http\Requests\Transaction\StoreTransactionRequest;
use App\Http\Requests\Transaction\UpdateTransactionRequest;
use App\Models\Transaction;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'type' => request()->string('type')->toString(),
            'category' => request()->string('category')->toString(),
        ];

        $userId = request()->user()->id;
        $transactionsQuery = Transaction::with('user')->where('user_id', $userId);
        $this->applySearchFilter($transactionsQuery, $filters['search'], ['title', 'category', 'notes']);
        $this->applyExactFilter($transactionsQuery, 'type', $filters['type']);
        $this->applyExactFilter($transactionsQuery, 'category', $filters['category']);

        $income = (float) (clone $transactionsQuery)
            ->where('type', TransactionType::Income->value)
            ->sum('amount');
        $expenses = (float) (clone $transactionsQuery)
            ->where('type', TransactionType::Expense->value)
            ->sum('amount');

        $transactions = $transactionsQuery
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        $categories = Transaction::query()
            ->where('user_id', $userId)
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values()
            ->all();

        return Inertia::render('transactions/index', [
            'transactions' => $transactions,
            'filters' => $filters,
            'categories' => $categories,
            'summary' => [
                'income' => round($income, 2),
                'expenses' => round($expenses, 2),
                'balance' => round($income - $expenses, 2),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('transactions/create');
    }

    public function store(StoreTransactionRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $transaction = Transaction::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Transaction created successfully.');
        }

        return redirect()->route('transactions.show', $transaction)
            ->with('success', 'Transaction created successfully.');
    }

    public function show(Transaction $transaction): Response
    {
        $this->authorize('view', $transaction);

        $transaction->load('user');

        return Inertia::render('transactions/show', [
            'transaction' => $transaction,
        ]);
    }

    public function edit(Transaction $transaction): Response
    {
        $this->authorize('update', $transaction);

        return Inertia::render('transactions/edit', [
            'transaction' => $transaction,
        ]);
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        $this->authorize('update', $transaction);

        $transaction->update($request->validated());

        return redirect()->route('transactions.show', $transaction)
            ->with('success', 'Transaction updated successfully.');
    }

    public function destroy(Transaction $transaction): RedirectResponse
    {
        $this->authorize('delete', $transaction);

        $transaction->deleteWithChildren();

        $this->flashUndo('Transaction deleted.', 'transactions', $transaction->id);

        return redirect()->route('transactions.index');
    }
}
