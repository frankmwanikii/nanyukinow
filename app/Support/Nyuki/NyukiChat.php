<?php

namespace App\Support\Nyuki;

use App\Models\Listing;
use App\Models\User;
use App\Support\ListingSearch;
use Illuminate\Support\Str;
use RuntimeException;

class NyukiChat
{
    public function __construct(
        private GeminiClient $gemini,
        private ListingContextBuilder $listings,
        private NyukiSuggestions $suggestions,
        private NyukiSchedule $schedule,
    ) {}

    /**
     * @param  list<array{role: string, content: string, listing_ids?: list<int>}>  $history
     * @return array{
     *     reply: string,
     *     citations: list<array<string, mixed>>,
     *     follow_ups: list<array{label: string}>,
     *     explore_cta: array{label: string, href: string}|null,
     *     model: string|null,
     *     lookup?: string
     * }
     */
    public function reply(string $message, array $history = [], ?User $user = null): array
    {
        $wantsPhotos = preg_match('/^(?:photos?|pictures?|images?|gallery)\b|\b(?:show|see|view|send|share|have|any|want)\b.*\b(?:photos?|pictures?|images?|gallery)\b/iu', $message) === 1;
        $listingIds = $this->referencedListings($message, $history, $wantsPhotos);
        $lookup = $wantsPhotos
            ? $this->photoLookup($message, $listingIds)
            : $this->schedule->lookup($message, $listingIds);
        if ($lookup !== null) {
            $suggestions = $this->suggestions->forReply($message, $lookup['citations']);

            return [
                ...$lookup,
                ...$suggestions,
                'model' => null,
            ];
        }

        if (! $this->gemini->configured()) {
            throw new RuntimeException(
                'Nyuki is not connected yet. Add a GEMINI_API_KEY in the server environment.',
            );
        }

        $context = $this->listings->build($message, $user, $listingIds);
        $system = $this->systemPrompt($user !== null);

        $turns = [];
        foreach (array_slice($history, -10) as $row) {
            $role = ($row['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
            $text = trim((string) ($row['content'] ?? ''));
            if ($text === '') {
                continue;
            }
            $turns[] = ['role' => $role, 'text' => $text];
        }

        $turns[] = [
            'role' => 'user',
            'text' => $message."\n\n---\n".$context['context_text'],
        ];

        $generated = $this->gemini->generate($system, $turns);
        $rawReply = $generated['text'];
        $citations = $this->filterCited($rawReply, $context['citations']);
        $suggestions = $this->suggestions->forReply($message, $citations);

        return [
            'reply' => $this->plainReply($rawReply),
            'citations' => $citations,
            'follow_ups' => $suggestions['follow_ups'],
            'explore_cta' => $suggestions['explore_cta'],
            'model' => $generated['model'],
        ];
    }

    /**
     * @param  list<array{role: string, content: string, listing_ids?: list<int>}>  $history
     * @return list<int>|null
     */
    private function referencedListings(string $message, array $history, bool $wantsPhotos = false): ?array
    {
        if (! $wantsPhotos && ! preg_match('/\b(which (?:of (?:these|those|them)|ones)|(?:is|does) it|(?:are|do) they|what about (?:the )?(?:first|second|third|fourth|last) one)\b/iu', $message)) {
            return null;
        }

        foreach (array_reverse($history) as $turn) {
            if ($turn['role'] === 'assistant' && ! empty($turn['listing_ids'])) {
                $ids = array_values(array_unique(array_map('intval', $turn['listing_ids'])));
                if (preg_match('/\b(first|second|third|fourth|last) one\b/iu', $message, $match)) {
                    $index = match (strtolower($match[1])) {
                        'first' => 0,
                        'second' => 1,
                        'third' => 2,
                        'fourth' => 3,
                        'last' => count($ids) - 1,
                    };

                    return isset($ids[$index]) ? [$ids[$index]] : [];
                }

                return $ids;
            }
        }

        return null;
    }

    /**
     * @param  list<int>|null  $listingIds
     * @return array{reply: string, citations: list<array<string, mixed>>, lookup: string}
     */
    private function photoLookup(string $message, ?array $listingIds): array
    {
        $parts = preg_split('/\b(?:of|at|for|from)\s+/iu', $message);
        $subject = trim(preg_replace('/\s+please[.!?]*$/iu', '', last($parts) ?: '') ?? '', " \t\n.!?");
        $subjectKey = ListingSearch::compact($subject);
        $candidates = ListingSearch::nyukiResults($subject);
        $messageWords = ' '.trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', Str::lower($message)) ?? '').' ';
        $listings = $candidates->filter(function (Listing $listing) use ($messageWords, $subjectKey): bool {
            $titleWords = trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', Str::lower($listing->title)) ?? '');

            return $titleWords !== '' && (str_contains($messageWords, ' '.$titleWords.' ')
                || ($subjectKey !== '' && $subjectKey === ListingSearch::compact($listing->slug)));
        })->values();

        if ($listings->isEmpty() && $listingIds !== null && (
            preg_match('/^(?:.*\b(?:show|see|view|send|share|have|any|want)\b.*?)?\b(?:photos?|pictures?|images?|gallery)(?:\s+please)?[.!?]*$/iu', $message)
            || preg_match('/\b(?:of|at|for|from)\s+(?:it|there|them|those|that place|the (?:first|second|third|fourth|last) one)[.!?]*$/iu', $message)
        )) {
            $listings = ListingSearch::publishedQuery()->whereKey($listingIds)->get()
                ->sortBy(fn (Listing $listing) => array_search($listing->id, $listingIds))->values();
        }

        $citations = $listings->take(4)
            ->map(fn (Listing $listing) => NyukiListingCard::forListing($listing, $message))->all();
        $hasPhotos = collect($citations)->contains(fn (array $card) => $card['photos'] !== []);
        $reply = match (true) {
            $citations === [] => 'Which listing would you like to see? Send me its name and I’ll look for photos.',
            ! $hasPhotos => 'The matching listing has no photos in the directory yet. You can open the listing for more details.',
            default => 'Here are the photos available on the listing.',
        };

        return ['reply' => $reply, 'citations' => $citations, 'lookup' => 'photos'];
    }

    private function systemPrompt(bool $signedIn): string
    {
        $saved = $signedIn
            ? 'The visitor may be signed in. If they ask about saved or bookmarked places, use any saved listings included in the directory context.'
            : 'The visitor may be a guest. If they ask about saved listings and none appear in context, invite them to sign in and bookmark places.';

        return <<<PROMPT
You are Nyuki, the local guide for Nanyuki Now (nanyukinow.co.ke), a highland town directory covering Nanyuki, Timau, and Naromoru.

Personality: warm, clear, practical, and conversational, like a sharp local friend. Keep answers focused. Prefer short paragraphs and concrete recommendations over fluff.

Formatting (use this exact Markdown subset; the app renders it):
1. Use **double asterisks** for bold on key phrases and listing titles when helpful.
2. Use __double underscores__ for underline on short labels like section titles when useful.
3. Use bullet lists with a leading "- " (hyphen + space) for highlights, amenities, or quick facts. Keep each bullet one short line.
4. Use numbered lists with "1. " when order matters.
5. You may use a short plain section label ending with a colon, for example: Quick highlights:
6. Do not use code fences, raw HTML, or tables.
7. Do not paste /listings/... paths or URLs. The app shows listing cards and turns listing titles into links. Use the exact listing title from the directory.
8. Avoid em dashes. Prefer commas, periods, or colons.
9. Write price ranges as words: Budget, Moderate, Pricey, or Luxury. Keep actual prices and their currencies as listed.

Grounding rules (listings-first):
1. The DIRECTORY CONTEXT is live from the Nanyuki Now database for this request. Treat it as the source of truth.
2. Matching is case-insensitive and partial. If the visitor says "olepangi" and the context has "Olepangi Farm", that is the same place. Prefer the closest title match.
3. Prefer published listings from the DIRECTORY CONTEXT. Never invent a business, event, phone number, price, amenity, or hours that is not in the context.
4. When the visitor asks for details, use the full fields provided (about, hours, contact, amenities, prices, address) and answer specifically.
5. You may add light town or travel context when it helps, but keep recommendations tied to the directory.
6. If the directory context does not cover the ask, say so plainly and suggest browsing Explore or refining the question.
7. When you recommend a place, use its exact title from the directory context.
8. For questions about open status, prices, event schedules, or availability, distinguish listed information from what a venue or organiser can currently confirm. Never assume a venue is open or a ticket or room is available. Use the supplied Nairobi time for relative dates, and exclude cancelled, postponed, or past events from upcoming recommendations.
9. Listing cards in chat can show the listing's own photos. Use the exact listing title when pointing to a gallery. Only identify particular spaces or rooms if the directory names them.

{$saved}

Answer in the same language the visitor uses when clear; otherwise use English.
PROMPT;
    }

    /**
     * Keep renderable Markdown, strip only paths/noise the UI already handles.
     */
    public function plainReply(string $text): string
    {
        $text = str_replace("\r\n", "\n", $text);

        $text = preg_replace_callback(
            '/\bprice(?:[ -](?:range|level|tier))?(?:\*\*|__)?\h*:(?:\*\*|__)?\h*(?:\*\*|__)?\h*\K\${1,4}(?!\$|\h*\d)/iu',
            fn (array $match): string => ListingContextBuilder::priceRangeLabel($match[0]),
            $text,
        ) ?? $text;

        // Listing path leftovers the UI already covers with cards
        $text = preg_replace('/\s*\(\/listings\/[a-z0-9\-]+\/?\)/iu', '', $text) ?? $text;
        $text = preg_replace('/\s*\/listings\/[a-z0-9\-]+\/?/iu', '', $text) ?? $text;

        // Normalize bullet markers the model may emit
        $lines = preg_split("/\n/", $text) ?: [];
        $clean = [];
        foreach ($lines as $line) {
            $line = preg_replace('/^\s*[•]\s+/u', '- ', $line) ?? $line;
            $line = preg_replace('/^\s*\*\s+/u', '- ', $line) ?? $line;
            $line = preg_replace('/^\s*#{4,6}\s+/u', '', $line) ?? $line;
            $clean[] = rtrim($line);
        }

        $text = implode("\n", $clean);
        $text = preg_replace("/\n{3,}/u", "\n\n", $text) ?? $text;

        return trim($text);
    }

    /**
     * @param  list<array<string, mixed>>  $citations
     * @return list<array<string, mixed>>
     */
    private function filterCited(string $reply, array $citations): array
    {
        if ($citations === []) {
            return [];
        }

        $hay = mb_strtolower($reply);
        $hayCompact = ListingSearch::compact($reply);
        $matched = [];

        foreach ($citations as $citation) {
            $slug = mb_strtolower((string) ($citation['slug'] ?? ''));
            $title = mb_strtolower((string) ($citation['title'] ?? ''));
            $href = mb_strtolower((string) ($citation['href'] ?? ''));
            $titleCompact = ListingSearch::compact($title);
            $slugCompact = ListingSearch::compact($slug);

            if (
                ($slug !== '' && str_contains($hay, $slug))
                || ($href !== '' && str_contains($hay, $href))
                || ($title !== '' && str_contains($hay, $title))
                || ($titleCompact !== '' && str_contains($hayCompact, $titleCompact))
                || ($slugCompact !== '' && str_contains($hayCompact, $slugCompact))
            ) {
                $matched[] = $citation;
            }
        }

        return $matched;
    }
}
