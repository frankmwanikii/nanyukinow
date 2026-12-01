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

class ListingChangesRequestedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public string $userName = '',
    ) {}

    public function envelope(): Envelope
    {
        $brand = MailBranding::context();

        return new Envelope(
            subject: 'Changes requested for “'.$this->listing->title.'”',
            replyTo: [
                new Address($brand['contactEmail'], $brand['appName']),
            ],
        );
    }

    public function content(): Content
    {
        $brand = MailBranding::context();
        $greetingName = trim($this->userName) !== '' ? trim($this->userName) : 'there';

        return new Content(
            html: 'mail.listing-changes-requested',
            text: 'mail.listing-changes-requested-text',
            with: [
                ...$brand,
                'greetingName' => $greetingName,
                'headline' => 'Changes requested',
                'intro' => 'please update your listing and submit it again for review.',
                'listingTitle' => $this->listing->title,
                'adminNotes' => $this->listing->review_notes,
                'supportLine' => 'Once you save your edits, submit the listing again and we will take another look.',
                'actionUrl' => route('account.listings.edit', $this->listing->slug),
                'actionLabel' => 'Edit listing',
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
