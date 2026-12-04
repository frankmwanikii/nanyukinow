<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Notifications\ListingVerificationReviewedNotification;
use App\Support\SafeHtml;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ListingVerificationController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString();
        if (! in_array($status, ['all', 'pending', 'approved', 'rejected'], true)) {
            $status = 'pending';
        }

        $q = trim($request->string('q')->toString());
        $perPage = min(50, max(10, $request->integer('per_page', 15)));

        $query = ListingVerification::query()
            ->with(['listing', 'user', 'reviewer'])
            ->latest();

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if ($q !== '') {
            $query->where(function ($builder) use ($q): void {
                $builder
                    ->where('notes', 'like', "%{$q}%")
                    ->orWhere('admin_notes', 'like', "%{$q}%")
                    ->orWhereHas('listing', function ($listingQuery) use ($q): void {
                        $listingQuery
                            ->where('title', 'like', "%{$q}%")
                            ->orWhere('slug', 'like', "%{$q}%");
                    })
                    ->orWhereHas('user', function ($userQuery) use ($q): void {
                        $userQuery
                            ->where('name', 'like', "%{$q}%")
                            ->orWhere('email', 'like', "%{$q}%");
                    });
            });
        }

        $verifications = $query
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (ListingVerification $verification) => $verification->toAdminArray());

        return Inertia::render('Admin/Verifications/Index', [
            'verifications' => $verifications,
            'filters' => [
                'q' => $q,
                'status' => $status,
                'per_page' => $perPage,
            ],
            'counts' => $this->counts(),
        ]);
    }

    public function show(ListingVerification $verification): Response
    {
        $verification->load(['listing', 'user', 'reviewer']);

        return Inertia::render('Admin/Verifications/Show', [
            'verification' => $verification->toAdminArray(),
            'counts' => $this->counts(),
        ]);
    }

    public function downloadDocument(
        Request $request,
        ListingVerification $verification,
        int $index,
    ): StreamedResponse {
        $documents = collect($verification->documents ?? [])
            ->filter(fn ($doc) => is_array($doc) && ! empty($doc['url']))
            ->values();

        abort_unless(isset($documents[$index]), 404);

        /** @var array{url: string, name?: string, mime?: string|null} $document */
        $document = $documents[$index];
        $relative = $this->publicStorageRelative((string) $document['url']);

        abort_unless(
            $relative !== null && Storage::disk('public')->exists($relative),
            404,
        );

        $name = filled($document['name'] ?? null)
            ? (string) $document['name']
            : basename($relative);
        $mime = filled($document['mime'] ?? null)
            ? (string) $document['mime']
            : (Storage::disk('public')->mimeType($relative) ?: 'application/octet-stream');
        $inline = $request->boolean('inline');

        return Storage::disk('public')->response(
            $relative,
            $name,
            [
                'Content-Type' => $mime,
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ],
            $inline ? 'inline' : 'attachment',
        );
    }

    public function approve(Request $request, ListingVerification $verification): RedirectResponse
    {
        abort_unless($verification->status === ListingVerification::STATUS_PENDING, 422);

        $data = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:1000'],
            'notify_owner' => ['nullable', 'boolean'],
        ]);

        $listing = null;

        DB::transaction(function () use ($request, $verification, $data, &$listing): void {
            $listing = Listing::query()->lockForUpdate()->findOrFail($verification->listing_id);
            $listing->is_verified = true;
            $listing->save();

            $verification->update([
                'status' => ListingVerification::STATUS_APPROVED,
                'admin_notes' => $data['admin_notes'] ?? null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            ListingVerification::query()
                ->where('listing_id', $listing->id)
                ->where('id', '!=', $verification->id)
                ->where('status', ListingVerification::STATUS_PENDING)
                ->update([
                    'status' => ListingVerification::STATUS_REJECTED,
                    'admin_notes' => 'Automatically closed. Another verification was approved.',
                    'reviewed_by' => $request->user()->id,
                    'reviewed_at' => now(),
                ]);
        });

        $verification->refresh();
        if ($request->boolean('notify_owner', true) && $listing?->user) {
            $listing->loadMissing('user');
            $listing->user->notify(new ListingVerificationReviewedNotification(
                $verification,
                $listing,
                'approved',
            ));
        }

        return redirect()
            ->route('admin.verifications.index', ['status' => 'pending'])
            ->with('success', 'Listing verified. Blue tick is now live.');
    }

    public function reject(Request $request, ListingVerification $verification): RedirectResponse
    {
        abort_unless($verification->status === ListingVerification::STATUS_PENDING, 422);

        $data = $request->validate([
            'admin_notes' => ['required', 'string', 'max:10000'],
            'notify_owner' => ['nullable', 'boolean'],
        ]);

        $adminNotes = SafeHtml::sanitizeMessage($data['admin_notes']);
        $notesLength = SafeHtml::plainTextLength($adminNotes);

        if ($notesLength < 1) {
            throw ValidationException::withMessages([
                'admin_notes' => 'Add a reason so the owner knows what to fix.',
            ]);
        }

        if ($notesLength > 1000) {
            throw ValidationException::withMessages([
                'admin_notes' => 'Keep the rejection reason under 1000 characters.',
            ]);
        }

        $verification->update([
            'status' => ListingVerification::STATUS_REJECTED,
            'admin_notes' => $adminNotes,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        $verification->refresh()->loadMissing(['listing.user']);
        $listing = $verification->listing;

        if ($request->boolean('notify_owner', true) && $listing?->user) {
            $listing->user->notify(new ListingVerificationReviewedNotification(
                $verification,
                $listing,
                'rejected',
            ));
        }

        return redirect()
            ->route('admin.verifications.index', ['status' => 'pending'])
            ->with('success', 'Verification rejected.');
    }

    public function destroy(Request $request, ListingVerification $verification): RedirectResponse
    {
        $statusFilter = $request->string('status')->toString();
        if (! in_array($statusFilter, ['all', 'pending', 'approved', 'rejected'], true)) {
            $statusFilter = $verification->status ?: 'pending';
        }

        DB::transaction(function () use ($verification): void {
            $listingId = $verification->listing_id;
            $wasApproved = $verification->status === ListingVerification::STATUS_APPROVED;

            $verification->delete();

            if (! $wasApproved || $listingId === null) {
                return;
            }

            $stillApproved = ListingVerification::query()
                ->where('listing_id', $listingId)
                ->where('status', ListingVerification::STATUS_APPROVED)
                ->exists();

            if (! $stillApproved) {
                Listing::query()
                    ->whereKey($listingId)
                    ->where('is_verified', true)
                    ->update(['is_verified' => false]);
            }
        });

        return redirect()
            ->route('admin.verifications.index', ['status' => $statusFilter])
            ->with('success', 'Verification deleted.');
    }

    /**
     * @return array{all: int, pending: int, approved: int, rejected: int}
     */
    private function counts(): array
    {
        $rows = ListingVerification::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        return [
            'all' => (int) $rows->sum(),
            'pending' => (int) ($rows[ListingVerification::STATUS_PENDING] ?? 0),
            'approved' => (int) ($rows[ListingVerification::STATUS_APPROVED] ?? 0),
            'rejected' => (int) ($rows[ListingVerification::STATUS_REJECTED] ?? 0),
        ];
    }

    private function publicStorageRelative(string $url): ?string
    {
        $marker = '/storage/';
        $pos = strpos($url, $marker);
        if ($pos === false) {
            return null;
        }

        $relative = substr($url, $pos + strlen($marker));

        return $relative !== '' ? $relative : null;
    }
}
