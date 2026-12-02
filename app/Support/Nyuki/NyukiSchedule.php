<?php

namespace App\Support\Nyuki;

use App\Models\Listing;
use App\Support\ListingPayload;
use App\Support\ListingSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class NyukiSchedule
{
    private const TIMEZONE = 'Africa/Nairobi';

    private const CARD_LIMIT = 4;

    /** @return array{reply: string, citations: list<array<string, mixed>>, lookup: string}|null */
    public function lookup(string $message, ?array $listingIds = null): ?array
    {
        $question = Str::lower(str_replace('’', "'", $message));
        $now = now(self::TIMEZONE);

        if (preg_match('/\b(open (?:right )?now|still open|wazi sasa)\b/u', $question)
            || ($listingIds !== null && preg_match('/\bopen\b/u', $question) && ! preg_match('/\b(today|tomorrow|tonight|weekend|after|until)\b/u', $question))) {
            return $this->openNow($question, $now, $listingIds);
        }

        if (preg_match("/\b(events?|what(?:'s| is) on|gigs?|concerts?|markets?|matukio)\b/u", $question)) {
            return $this->events($question, $now);
        }

        return null;
    }

    /** @return array{reply: string, citations: list<array<string, mixed>>, lookup: string} */
    private function openNow(string $question, Carbon $now, ?array $listingIds): array
    {
        $citations = [];
        $subject = preg_match('/^is (.+?) (?:still open|open (?:right )?now)\b/u', $question, $match)
            ? trim($match[1])
            : null;

        if ($listingIds === null && $subject !== null && ! preg_match('/^(it|anything|anywhere|there)\b/u', $subject)) {
            $name = ListingSearch::compact($subject);
            $matches = ListingSearch::nyukiResults($subject)
                ->filter(fn (Listing $listing) => str_starts_with(ListingSearch::compact($listing->title), $name)
                    || ListingSearch::compact($listing->slug) === $name);
            $listing = $matches->first(fn (Listing $listing) => ListingSearch::compact($listing->title) === $name
                || ListingSearch::compact($listing->slug) === $name);
            if ($listing === null && $matches->count() === 1 && strlen($name) >= 3) {
                $listing = $matches->first();
            }
            if ($listing === null || $listing->category?->slug === 'events') {
                $reply = 'I couldn’t match that place to a business listing. Try its full listing name.';
            } else {
                $closing = $this->closingTime($listing->hours, $now);
                $reply = $closing !== null
                    ? "According to the listed hours, {$listing->title} is due to close {$this->closingLabel($closing, $now)}."
                    : "I couldn’t confirm that {$listing->title} is open now from the listed hours.";
                $citations[] = $this->card($listing, $closing !== null ? $this->openLabel($closing, $now) : 'Open status unconfirmed');
            }
        } else {
            $query = $this->forLocation(ListingSearch::publishedQuery(), $question)
                ->whereHas('category', fn (Builder $category) => $category->where('slug', '!=', 'events'))
                ->whereNotNull('hours');
            if ($listingIds !== null) {
                $query->whereKey($listingIds);
            }
            $categories = [];
            foreach ([
                'eat-drink' => '/\b(caf[eé]s?|restaurants?|coffee|food|eat|lunch|dinner|breakfast|brunch)\b/u',
                'shopping' => '/\b(shops?|stores?|shopping|supermarkets?)\b/u',
                'stay' => '/\b(hotels?|stays?|lodges?)\b/u',
                'services' => '/\b(services?)\b/u',
            ] as $category => $pattern) {
                if (preg_match($pattern, $question)) {
                    $categories[] = $category;
                }
            }
            if ($categories !== []) {
                $query->whereHas('category', fn (Builder $category) => $category->whereIn('slug', $categories));
            }

            foreach ($query->lazyById(100) as $listing) {
                $closing = $this->closingTime($listing->hours, $now);
                if ($closing === null) {
                    continue;
                }
                $citations[] = $this->card($listing, $this->openLabel($closing, $now));
                if (count($citations) === self::CARD_LIMIT) {
                    break;
                }
            }

            $reply = $citations === []
                ? 'I couldn’t confirm any matching places are open from the hours in the directory.'
                : 'These places are scheduled to be open now according to the Nanyuki Now directory. Holiday hours and temporary closures may differ.';
        }

        return ['reply' => $reply, 'citations' => $citations, 'lookup' => 'open_now'];
    }

    /** @return array{reply: string, citations: list<array<string, mixed>>, lookup: string}|null */
    private function events(string $question, Carbon $now): ?array
    {
        $today = $now->copy()->startOfDay();
        $saturday = $today->copy()->subDays(($today->dayOfWeek + 1) % 7);
        if (! $today->isWeekend()) {
            $saturday->addWeek();
        }

        [$start, $end] = match (true) {
            preg_match('/\b(saturday|jumamosi)\b/u', $question) === 1 => [
                $saturday->copy()->addDays($today->isSunday() ? 7 : 0)->setTime(preg_match('/\b(night|evening)\b/u', $question) ? 18 : 0, 0),
                $saturday->copy()->addDays($today->isSunday() ? 8 : 1),
            ],
            preg_match('/\b(sunday|jumapili)\b/u', $question) === 1 => [$saturday->copy()->addDay(), $saturday->copy()->addDays(2)],
            preg_match('/\b(weekend|wikendi)\b/u', $question) === 1 => [$saturday, $saturday->copy()->addDays(2)],
            preg_match('/\b(tomorrow|kesho)\b/u', $question) === 1 => [$today->copy()->addDay(), $today->copy()->addDays(2)],
            preg_match('/\b(tonight|leo usiku)\b/u', $question) === 1 => [$today->copy()->setTime(18, 0), $today->copy()->addDay()],
            preg_match('/\b(today|leo)\b/u', $question) === 1 => [$today, $today->copy()->addDay()],
            default => [null, null],
        };

        if ($start === null || $end === null || preg_match('/\b(next|last|past|previous)\b/u', $question)) {
            return null;
        }

        // The listing editor saves timezone-free local start/end times.
        $from = max($start, $now)->toDateTimeString();
        $until = $end->toDateTimeString();
        $citations = [];

        $query = $this->forLocation(ListingSearch::publishedQuery(), $question)
            ->whereHas('category', fn (Builder $category) => $category->where('slug', 'events'))
            ->where('start_at', '<', $until)
            ->where(fn (Builder $dates) => $dates
                ->where('start_at', '>=', $from)
                ->orWhere('end_at', '>', $from))
            ->orderBy('start_at')
            ->orderBy('id');

        $eventType = match (true) {
            preg_match('/\b(markets?)\b/u', $question) === 1 => 'market',
            preg_match('/\b(gigs?|concerts?)\b/u', $question) === 1 => 'music',
            default => null,
        };
        if ($eventType !== null) {
            $terms = $eventType === 'music' ? ['concert', 'gig', 'live music'] : ['market'];
            $query->where(function (Builder $types) use ($terms): void {
                foreach ($terms as $term) {
                    $types->orWhereLike('title', "%{$term}%")
                        ->orWhereLike('description', "%{$term}%");
                }
            });
        }

        foreach ($query->lazy(100) as $listing) {
            if (! self::isScheduledEvent($listing)) {
                continue;
            }
            $eventStart = $listing->start_at->copy()->shiftTimezone(self::TIMEZONE);
            $citations[] = $this->card($listing, 'Listed start: '.$eventStart->format('D, j M · g:i a').' EAT');
            if (count($citations) === self::CARD_LIMIT) {
                break;
            }
        }

        $window = $start->isSameDay($end->copy()->subSecond())
            ? $start->format('l, j M').($start->hour === 18 ? ' from 6 pm' : '')
            : $start->format('D, j M').' to '.$end->copy()->subSecond()->format('D, j M');
        $reply = $citations === []
            ? "I found no upcoming event listings for {$window} (Nairobi time)."
            : "Here’s what’s listed for {$window} (Nairobi time). Check with the organiser for ticket availability and any changes.";

        return ['reply' => $reply, 'citations' => $citations, 'lookup' => 'events'];
    }

    public static function isScheduledEvent(Listing $listing): bool
    {
        $status = $listing->details['event_status'] ?? '';
        if (! is_string($status)) {
            return false;
        }

        return in_array(Str::lower(trim($status)), ['', 'scheduled', 'rescheduled'], true);
    }

    private function forLocation(Builder $query, string $question): Builder
    {
        $locations = array_filter([
            'timau' => preg_match('/\btimau\b/u', $question),
            'naro moru' => preg_match('/\bnaro[\s-]*moru\b/u', $question),
            'nanyuki' => preg_match('/\bnanyuki\b/u', $question),
        ]);
        if ($locations === []) {
            return $query;
        }

        return $query->where(function (Builder $places) use ($locations): void {
            foreach (array_keys($locations) as $location) {
                $names = $location === 'naro moru' ? ['naro moru', 'naromoru', 'naro-moru'] : [$location];
                foreach ($names as $name) {
                    foreach (['location', 'city', 'address', 'venue'] as $column) {
                        $places->orWhereLike($column, "%{$name}%");
                    }
                }
            }
        });
    }

    private function closingTime(?array $hours, Carbon $now): ?Carbon
    {
        $closing = null;

        foreach ($hours ?? [] as $key => $row) {
            if (is_string($row) && preg_match('/^\s*(.+?)\s*[-–—]\s*(.+?)\s*$/u', $row, $interval)) {
                $row = ['open' => $interval[1], 'close' => $interval[2]];
            }
            if (! is_array($row) || filter_var($row['closed'] ?? false, FILTER_VALIDATE_BOOL)) {
                continue;
            }

            $date = $row['date'] ?? null;
            $day = Str::lower(trim((string) ($row['day'] ?? $key)));
            $opens = $this->clockMinutes($row['open'] ?? $row['from'] ?? null);
            $closes = $this->clockMinutes($row['close'] ?? $row['to'] ?? null);
            if ($opens === null || $closes === null || $opens === $closes) {
                continue;
            }

            foreach ([$now->copy()->startOfDay(), $now->copy()->subDay()->startOfDay()] as $midnight) {
                if (! $this->appliesOn($hours, $midnight, $date, $day)) {
                    continue;
                }
                $openAt = $midnight->copy()->addMinutes($opens);
                $closeAt = $midnight->copy()->addMinutes($closes + ($closes < $opens ? 1440 : 0));
                if ($now->gte($openAt) && $now->lt($closeAt) && ($closing === null || $closeAt->gt($closing))) {
                    $closing = $closeAt;
                }
            }
        }

        return $closing;
    }

    private function appliesOn(array $hours, Carbon $day, mixed $date, string $weekday): bool
    {
        if ($date !== null) {
            return $date === $day->toDateString();
        }

        foreach ($hours as $row) {
            if (is_array($row) && ($row['date'] ?? null) === $day->toDateString()) {
                return false;
            }
        }

        return in_array($weekday, [Str::lower($day->format('l')), Str::lower($day->format('D'))], true);
    }

    private function clockMinutes(mixed $time): ?int
    {
        if (! is_string($time) || ! preg_match('/^\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*$/i', $time, $match)) {
            return null;
        }

        $hours = (int) $match[1];
        $minutes = (int) ($match[2] ?? 0);
        $period = Str::lower($match[3] ?? '');
        if ($period !== '') {
            return $hours >= 1 && $hours <= 12 ? ($hours % 12 + ($period === 'pm' ? 12 : 0)) * 60 + $minutes : null;
        }

        return $hours < 24 || ($hours === 24 && $minutes === 0) ? $hours * 60 + $minutes : null;
    }

    private function closingLabel(Carbon $closing, Carbon $now): string
    {
        return ($closing->isSameDay($now) ? 'at ' : 'tomorrow at ').$closing->format('g:i a').' EAT';
    }

    private function openLabel(Carbon $closing, Carbon $now): string
    {
        return 'Open according to listing until '.$closing->format('g:i a').' EAT'.($closing->isSameDay($now) ? '' : ' tomorrow');
    }

    /** @return array<string, mixed> */
    private function card(Listing $listing, string $schedule): array
    {
        return [
            ...ListingPayload::card($listing),
            'href' => route('listings.show', $listing->slug, absolute: false),
            'schedule' => $schedule,
            'source' => 'Nanyuki Now listing',
            'listingUpdatedAt' => $listing->updated_at?->copy()->setTimezone(self::TIMEZONE)->format('j M Y'),
        ];
    }
}
