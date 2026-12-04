<?php

namespace App\Mail;

use App\Models\Listing;
use App\Support\MailBranding;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public string $outcome,
        public string $userName = '',
    ) {}

    public function envelope(): Envelope
    {
        $brand = MailBranding::context();
        $published = $this->outcome === 'published';

        return new Envelope(
            subject: $published
                ? '“'.$this->listing->title.'” is now live on Nanyuki Now'
                : 'Update on “'.$this->listing->title.'”',
            replyTo: [
                new Address($brand['contactEmail'], $brand['appName']),
            ],
        );
    }

    public function content(): Content
    {
        $brand = MailBranding::context();
        $published = $this->outcome === 'published';
        $greetingName = trim($this->userName) !== '' ? trim($this->userName) : 'there';

        return new Content(
            html: 'mail.listing-reviewed',
            text: 'mail.listing-reviewed-text',
            with: [
                ...$brand,
                'greetingName' => $greetingName,
                'headline' => $published ? 'Listing approved' : 'Listing update',
                'intro' => $published
                    ? 'good news. Your listing is now live on Nanyuki Now.'
                    : 'your listing status is now '.$this->outcome.'.',
                'listingTitle' => $this->listing->title,
                'supportLine' => $published
                    ? 'Share it with customers, keep the details fresh, and reply when people get in touch.'
                    : 'You can review the listing from your account any time.',
                'actionUrl' => $published
                    ? route('listings.show', $this->listing->slug)
                    : route('account.index'),
                'actionLabel' => $published ? 'View listing' : 'Open account',
                'disclaimer' => 'This email is about a listing on your '.$brand['appName'].' account. Never share passwords or payment PINs with anyone. If you need help,',
            ],
        );
    }

    /**
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
