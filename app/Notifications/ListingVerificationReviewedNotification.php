<?php

namespace App\Notifications;

use App\Mail\ListingVerificationReviewedMail;
use App\Models\Listing;
use App\Models\ListingVerification;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ListingVerificationReviewedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public ListingVerification $verification,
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

    public function toMail(object $notifiable): ListingVerificationReviewedMail
    {
        $email = (string) ($notifiable->routeNotificationFor('mail')
            ?? $notifiable->email
            ?? '');

        return (new ListingVerificationReviewedMail(
            verification: $this->verification,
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
        $approved = $this->outcome === 'approved';

        return [
            'type' => 'listing_verification_reviewed',
            'title' => $approved ? 'Verified on Nanyuki Now' : 'Verification needs another look',
            'body' => $approved
                ? "“{$this->listing->title}” earned the verified mark. Locals and visitors can trust it is a real place on the directory."
                : "We could not verify “{$this->listing->title}” with the documents you sent. Upload clearer proof and request verification again.",
            'action_url' => $approved
                ? route('listings.show', $this->listing->slug)
                : route('account.listings.verification.create', $this->listing->slug),
            'action_label' => $approved ? 'See your listing' : 'Upload new documents',
            'listing_id' => $this->listing->id,
            'listing_title' => $this->listing->title,
            'verification_id' => $this->verification->id,
            'outcome' => $this->outcome,
            'icon' => $approved ? 'check' : 'listing',
            'sender_name' => 'Nanyuki Now',
            'sender_avatar' => '/images/logo.png',
        ];
    }
}
