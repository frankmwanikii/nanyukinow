<?php

namespace App\Notifications;

use App\Mail\ListingChangesRequestedMail;
use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ListingChangesRequestedNotification extends Notification
{
    use Queueable;

    public function __construct(public Listing $listing) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): ListingChangesRequestedMail
    {
        $email = (string) ($notifiable->routeNotificationFor('mail')
            ?? $notifiable->email
            ?? '');

        return (new ListingChangesRequestedMail(
            listing: $this->listing,
            userName: (string) ($notifiable->name ?? ''),
        ))->to($email);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $notes = trim((string) ($this->listing->review_notes ?? ''));
        $body = $notes !== ''
            ? "“{$this->listing->title}” needs a few fixes before it can go live. {$notes}"
            : "“{$this->listing->title}” needs a few fixes before it can go live.";

        return [
            'type' => 'listing_changes_requested',
            'title' => 'A few edits will get you live',
            'body' => $body,
            'action_url' => route('account.listings.edit', $this->listing->slug),
            'action_label' => 'Fix listing',
            'listing_id' => $this->listing->id,
            'listing_title' => $this->listing->title,
            'review_notes' => $this->listing->review_notes,
            'icon' => 'listing',
            'sender_name' => 'Nanyuki Now',
            'sender_avatar' => '/images/logo.png',
        ];
    }
}
