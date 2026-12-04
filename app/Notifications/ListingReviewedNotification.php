<?php

namespace App\Notifications;

use App\Mail\ListingReviewedMail;
use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ListingReviewedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Listing $listing,
        public string $outcome,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): ListingReviewedMail
    {
        $email = (string) ($notifiable->routeNotificationFor('mail')
            ?? $notifiable->email
            ?? '');

        return (new ListingReviewedMail(
            listing: $this->listing,
            outcome: $this->outcome,
            userName: (string) ($notifiable->name ?? ''),
        ))->to($email);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $published = $this->outcome === 'published';

        return [
            'type' => 'listing_reviewed',
            'title' => $published ? 'Your listing is live' : 'Listing status updated',
            'body' => $published
                ? "“{$this->listing->title}” is on Nanyuki Now. People searching the town can find you."
                : "“{$this->listing->title}” is now marked as {$this->outcome}. Open your account to review the details.",
            'action_url' => $published
                ? route('listings.show', $this->listing->slug)
                : route('account.index'),
            'action_label' => $published ? 'See your listing' : 'Open account',
            'listing_id' => $this->listing->id,
            'listing_title' => $this->listing->title,
            'outcome' => $this->outcome,
            'icon' => $published ? 'check' : 'listing',
            'sender_name' => 'Nanyuki Now',
            'sender_avatar' => '/images/logo.png',
        ];
    }
}
