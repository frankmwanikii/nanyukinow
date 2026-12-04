<?php

namespace App\Mail;

use App\Models\Listing;
use App\Models\ListingVerification;
use App\Support\MailBranding;
use App\Support\SafeHtml;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingVerificationReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public ListingVerification $verification,
        public Listing $listing,
        public string $outcome,
        public string $userName = '',
    ) {}

    public function envelope(): Envelope
    {
        $brand = MailBranding::context();
        $approved = $this->outcome === 'approved';

        return new Envelope(
            subject: $approved
                ? '“'.$this->listing->title.'” is verified on Nanyuki Now'
                : 'Verification needs another look for “'.$this->listing->title.'”',
            replyTo: [
                new Address($brand['contactEmail'], $brand['appName']),
            ],
        );
    }

    public function content(): Content
    {
        $brand = MailBranding::context();
        $approved = $this->outcome === 'approved';
        $greetingName = trim($this->userName) !== '' ? trim($this->userName) : 'there';
        $adminNotesHtml = null;
        $adminNotesPlain = null;

        if (! $approved && filled($this->verification->admin_notes)) {
            $adminNotesHtml = SafeHtml::sanitizeMessage($this->verification->admin_notes);
            $adminNotesPlain = SafeHtml::toPlainText(
                $adminNotesHtml !== ''
                    ? $adminNotesHtml
                    : $this->verification->admin_notes,
            );
            if ($adminNotesHtml === '') {
                $adminNotesHtml = null;
            }
            if ($adminNotesPlain === '') {
                $adminNotesPlain = null;
            }
        }

        return new Content(
            html: 'mail.listing-verification-reviewed',
            text: 'mail.listing-verification-reviewed-text',
            with: [
                ...$brand,
                'greetingName' => $greetingName,
                'headline' => $approved ? 'Verified on Nanyuki Now' : 'Verification needs another look',
                'intro' => $approved
                    ? 'your listing earned the verified mark. Locals and visitors can trust it is a real place on the directory.'
                    : 'we could not verify your listing with the documents you sent.',
                'listingTitle' => $this->listing->title,
                'adminNotesHtml' => $adminNotesHtml,
                'adminNotesPlain' => $adminNotesPlain,
                'supportLine' => $approved
                    ? 'Thanks for helping keep Nanyuki Now trustworthy.'
                    : 'Upload clearer proof and request verification again anytime.',
                'actionUrl' => $approved
                    ? route('listings.show', $this->listing->slug)
                    : route('account.listings.verification.create', $this->listing->slug),
                'actionLabel' => $approved ? 'See your listing' : 'Upload new documents',
                'disclaimer' => 'This email is about listing verification on your '.$brand['appName'].' account. Never share passwords or payment PINs with anyone. If you need help,',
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
