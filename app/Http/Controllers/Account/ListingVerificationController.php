<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Support\ListingMedia;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ListingVerificationController extends Controller
{
    public function create(Request $request, Listing $listing): Response|RedirectResponse
    {
        $this->authorize('update', $listing);

        if ($listing->is_verified) {
            return redirect()
                ->route('account.listings.index')
                ->with('success', 'This listing is already verified.');
        }

        if (! $listing->is_published || $listing->status !== 'published') {
            return redirect()
                ->route('account.listings.index')
                ->with('error', 'Publish your listing before requesting verification.');
        }

        $pending = ListingVerification::query()
            ->where('listing_id', $listing->id)
            ->where('status', ListingVerification::STATUS_PENDING)
            ->exists();

        if ($pending) {
            return redirect()
                ->route('account.listings.index')
                ->with('success', 'A verification request is already under review.');
        }

        return Inertia::render('Account/Listings/RequestVerification', [
            'listing' => [
                'id' => $listing->id,
                'title' => $listing->title,
                'slug' => $listing->slug,
                'image_url' => $listing->image_url,
                'location' => $listing->location,
                'is_verified' => (bool) $listing->is_verified,
            ],
            'proofTypes' => collect(ListingVerification::PROOF_TYPES)
                ->map(fn (string $label, string $value) => [
                    'value' => $value,
                    'label' => $label,
                ])
                ->values()
                ->all(),
        ]);
    }

    public function store(Request $request, Listing $listing): RedirectResponse
    {
        $this->authorize('update', $listing);

        if ($listing->is_verified) {
            return redirect()
                ->route('account.listings.index')
                ->with('success', 'This listing is already verified.');
        }

        if (! $listing->is_published || $listing->status !== 'published') {
            return redirect()
                ->route('account.listings.index')
                ->with('error', 'Publish your listing before requesting verification.');
        }

        $pending = ListingVerification::query()
            ->where('listing_id', $listing->id)
            ->where('status', ListingVerification::STATUS_PENDING)
            ->exists();

        if ($pending) {
            return redirect()
                ->route('account.listings.index')
                ->with('error', 'A verification request is already under review.');
        }

        $data = $request->validate([
            'proof_type' => ['required', 'string', Rule::in(array_keys(ListingVerification::PROOF_TYPES))],
            'notes' => ['nullable', 'string', 'max:2000'],
            'documents' => ['required', 'array', 'min:1', 'max:5'],
            'documents.*' => [
                'file',
                'max:8192',
                'mimes:jpg,jpeg,png,webp,gif,pdf,doc,docx',
            ],
            'confirmed' => ['accepted'],
        ], [
            'documents.required' => 'Upload at least one proof document.',
            'confirmed.accepted' => 'Confirm the documents are yours and accurate.',
        ]);

        $documents = [];
        foreach ($request->file('documents', []) as $file) {
            if (! $file) {
                continue;
            }

            $mime = (string) ($file->getClientMimeType() ?: $file->getMimeType() ?: '');
            $url = str_starts_with($mime, 'image/')
                ? ListingMedia::store($file, 'listings/verifications')
                : ListingMedia::storeFile($file, 'listings/verifications');

            $documents[] = [
                'url' => $url,
                'name' => $file->getClientOriginalName(),
                'mime' => $mime !== '' ? $mime : null,
                'size' => $file->getSize(),
            ];
        }

        if ($documents === []) {
            return back()->withErrors([
                'documents' => 'Upload at least one proof document.',
            ]);
        }

        ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $request->user()->id,
            'proof_type' => $data['proof_type'],
            'notes' => $data['notes'] ?? null,
            'documents' => $documents,
            'status' => ListingVerification::STATUS_PENDING,
        ]);

        return redirect()
            ->route('account.listings.index')
            ->with('success', 'Verification request submitted. We will review your documents.');
    }
}
