<?php

namespace Tests\Feature;

use App\Mail\ListingInquiryConfirmationMail;
use App\Mail\ListingInquiryMail;
use App\Models\Category;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Message;
use App\Models\SiteSetting;
use App\Models\User;
use App\Notifications\WelcomeMemberNotification;
use App\Support\Recaptcha;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class MemberMessagesTest extends TestCase
{
    use RefreshDatabase;

    private function makeListing(User $owner, array $overrides = []): Listing
    {
        $category = Category::query()->create([
            'name' => 'Stays',
            'slug' => 'stays-'.uniqid(),
            'sort_order' => 1,
        ]);

        return Listing::query()->create(array_merge([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Highland Lodge',
            'slug' => 'highland-lodge-'.uniqid(),
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'claimed',
            'is_published' => true,
            'location' => 'Nanyuki',
            'email' => 'lodge@example.com',
        ], $overrides));
    }

    public function test_guest_can_contact_listing_owner(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner);

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'phone' => '0712345678',
                'message' => 'Is this available next weekend?',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertRedirect();

        $conversation = Conversation::query()->where('listing_id', $listing->id)->first();
        $this->assertNotNull($conversation);
        $this->assertTrue($conversation->isParticipant($owner));
        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane Wanjiru',
            'body' => 'Is this available next weekend?',
        ]);

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) use ($listing) {
            $mail->assertHasReplyTo('jane@example.com', 'Jane Wanjiru');
            $mail->assertTo('lodge@example.com');
            $mail->assertSeeInText('Is this available next weekend?');
            $mail->assertSeeInHtml('New inquiry');
            $mail->assertSeeInHtml('Is this available next weekend?');

            return $mail->listing->is($listing)
                && $mail->senderEmail === 'jane@example.com';
        });

        Mail::assertSent(ListingInquiryConfirmationMail::class, function (ListingInquiryConfirmationMail $mail) use ($listing) {
            $mail->assertTo('jane@example.com');
            $mail->assertSeeInHtml('Message on its way');
            $mail->assertSeeInHtml('Is this available next weekend?');

            return $mail->listing->is($listing)
                && $mail->senderEmail === 'jane@example.com';
        });
    }

    public function test_contact_message_rejects_over_200_words(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner);
        $body = implode(' ', array_fill(0, 201, 'safari'));

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'message' => $body,
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertSessionHasErrors([
                'message' => 'Messages can be at most 200 words.',
            ]);

        $this->assertDatabaseCount('messages', 0);
        Mail::assertNothingSent();
    }

    public function test_authenticated_member_message_lands_in_owner_inbox_and_email(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $member = User::factory()->create([
            'name' => 'Amina Otieno',
            'email' => 'amina@example.com',
        ]);
        $listing = $this->makeListing($owner);

        $this->actingAs($member)
            ->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Amina',
                'last_name' => 'Otieno',
                'email' => 'amina@example.com',
                'phone' => '0700111222',
                'message' => 'Can we book a table for Saturday evening?',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertRedirect();

        $conversation = Conversation::query()->where('listing_id', $listing->id)->first();
        $this->assertNotNull($conversation);
        $this->assertTrue($conversation->isParticipant($owner));
        $this->assertTrue($conversation->isParticipant($member));
        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conversation->id,
            'user_id' => $member->id,
            'body' => 'Can we book a table for Saturday evening?',
        ]);

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) {
            $mail->assertTo('lodge@example.com');
            $mail->assertSeeInText('Can we book a table for Saturday evening?');

            return $mail->senderEmail === 'amina@example.com';
        });

        $this->actingAs($owner)
            ->get(route('account.messages'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Messages/Index')
                ->has('conversations', 1)
                ->where('conversations.0.listing_title', $listing->title));
    }

    public function test_contact_inquiry_email_includes_uploaded_attachments(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner);
        $file = UploadedFile::fake()->create('floor-plan.pdf', 200, 'application/pdf');

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'message' => 'Here is the floor plan.',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
                'attachments' => [$file],
            ])
            ->assertRedirect();

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) {
            $mail->assertTo('lodge@example.com');

            return count($mail->files) === 1
                && ($mail->files[0]['name'] ?? null) === 'floor-plan.pdf';
        });
    }

    public function test_contact_email_falls_back_to_owner_and_requires_sender_email(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner, ['email' => null]);

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'message' => 'Hello',
            ])
            ->assertSessionHasErrors('email');

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'message' => 'Hello again',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertRedirect();

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) {
            $mail->assertTo('owner@example.com');

            return true;
        });

        Mail::assertSent(ListingInquiryConfirmationMail::class, function (ListingInquiryConfirmationMail $mail) {
            $mail->assertTo('jane@example.com');

            return true;
        });
    }

    public function test_guest_can_contact_unclaimed_listing_using_the_listing_email(): void
    {
        Mail::fake();

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner, [
            'user_id' => null,
            'claim_status' => 'unclaimed',
            'email' => 'cakes@example.com',
        ]);

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'message' => 'Do you have a chocolate cake today?',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertRedirect()
            ->assertSessionHas('success', 'Message sent successfully.');

        $conversation = Conversation::query()->where('listing_id', $listing->id)->first();
        $this->assertNotNull($conversation);
        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane Wanjiru',
            'guest_email' => 'jane@example.com',
            'body' => 'Do you have a chocolate cake today?',
        ]);

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) use ($listing) {
            $mail->assertTo('cakes@example.com');
            $mail->assertHasReplyTo('jane@example.com', 'Jane Wanjiru');

            return $mail->listing->is($listing);
        });

        Mail::assertSent(ListingInquiryConfirmationMail::class, function (ListingInquiryConfirmationMail $mail) {
            $mail->assertTo('jane@example.com');

            return true;
        });
    }

    public function test_guest_contact_falls_back_to_site_email_when_listing_has_no_owner_or_email(): void
    {
        Mail::fake();

        SiteSetting::query()->create([
            'group' => 'pages',
            'key' => 'contact_email',
            'label' => 'Contact email',
            'type' => 'text',
            'value' => 'hello@nanyukinow.co.ke',
        ]);

        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $listing = $this->makeListing($owner, [
            'user_id' => null,
            'claim_status' => 'unclaimed',
            'email' => null,
        ]);

        $this->from(route('listings.show', $listing->slug))
            ->post(route('listings.contact', $listing->slug), [
                'first_name' => 'Jane',
                'last_name' => 'Wanjiru',
                'email' => 'jane@example.com',
                'message' => 'Are you open on Christmas Day?',
                'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
            ])
            ->assertRedirect()
            ->assertSessionHas('success', 'Message sent successfully.');

        Mail::assertSent(ListingInquiryMail::class, function (ListingInquiryMail $mail) {
            $mail->assertTo('hello@nanyukinow.co.ke');

            return true;
        });
    }

    public function test_inbox_shows_chats_and_alerts(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $owner->notify(new WelcomeMemberNotification);

        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id, ['last_read_at' => null]);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'body' => 'Hello',
        ]);

        $this->actingAs($owner)
            ->get(route('account.messages'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Messages/Index')
                ->has('conversations', 1)
                ->has('notifications', 1)
                ->where('unread.total', 2));
    }

    public function test_opening_chat_marks_read_and_shows_thread(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);

        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id, ['last_read_at' => null]);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'body' => 'Hello from Jane',
        ]);

        $this->actingAs($owner)
            ->get(route('account.messages.show', $conversation))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Messages/Index')
                ->where('activeType', 'chat')
                ->has('active.messages', 1));

        $this->assertNotNull(
            $conversation->participants()->where('users.id', $owner->id)->first()->pivot->last_read_at
        );
    }

    public function test_chat_thread_lists_messages_oldest_first(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);

        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id, ['last_read_at' => null]);

        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'body' => 'Older message',
            'created_at' => now()->subMinutes(2),
            'updated_at' => now()->subMinutes(2),
        ]);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $owner->id,
            'body' => 'Newest message',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($owner)
            ->get(route('account.messages.show', $conversation))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('active.messages.0.body', 'Older message')
                ->where('active.messages.1.body', 'Newest message'));
    }

    public function test_notification_opens_in_messages_inbox(): void
    {
        $user = User::factory()->create();
        $user->notify(new WelcomeMemberNotification);
        $notification = $user->notifications()->first();

        $this->actingAs($user)
            ->post(route('account.notifications.read', $notification->id))
            ->assertRedirect(route('account.messages', [
                'tab' => 'alerts',
                'n' => $notification->id,
            ]));

        $this->actingAs($user)
            ->get(route('account.messages', ['tab' => 'alerts', 'n' => $notification->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('activeType', 'alert')
                ->where('active.id', $notification->id));
    }

    public function test_member_can_delete_alert_and_chat(): void
    {
        $owner = User::factory()->create();
        $owner->notify(new WelcomeMemberNotification);
        $notification = $owner->notifications()->first();

        $listing = $this->makeListing($owner);
        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'body' => 'Hello',
        ]);

        $this->actingAs($owner)
            ->delete(route('account.messages.alerts.destroy', $notification->id))
            ->assertRedirect(route('account.messages', ['tab' => 'alerts']));

        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);

        $this->actingAs($owner)
            ->delete(route('account.messages.destroy', $conversation))
            ->assertRedirect(route('account.messages', ['tab' => 'chats']));

        $this->assertDatabaseMissing('conversations', ['id' => $conversation->id]);
    }

    public function test_notifications_index_redirects_to_messages(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('account.notifications'))
            ->assertRedirect(route('account.messages', ['tab' => 'alerts']));
    }

    public function test_member_can_reply_with_attachment(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);

        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'guest_email' => 'jane@example.com',
            'body' => 'Hello',
        ]);

        $file = UploadedFile::fake()->image('menu.jpg', 400, 300);

        $this->actingAs($owner)
            ->post(route('account.messages.reply', $conversation), [
                'body' => 'Here is the menu',
                'attachments' => [$file],
            ])
            ->assertRedirect(route('account.messages.show', $conversation));

        $reply = Message::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $owner->id)
            ->latest('id')
            ->first();

        $this->assertNotNull($reply);
        $this->assertSame('Here is the menu', $reply->body);
        $this->assertIsArray($reply->attachments);
        $this->assertCount(1, $reply->attachments);
        $this->assertSame('menu.jpg', $reply->attachments[0]['name']);

        $this->actingAs($owner)
            ->get(route('account.messages.attachment', [
                'conversation' => $conversation,
                'message' => $reply,
                'index' => 0,
            ]))
            ->assertOk()
            ->assertHeader('content-disposition');

        $previewDisposition = $this->actingAs($owner)
            ->get(route('account.messages.attachment', [
                'conversation' => $conversation,
                'message' => $reply,
                'index' => 0,
            ]))
            ->headers
            ->get('content-disposition');

        $this->assertNotNull($previewDisposition);
        $this->assertStringContainsString('inline', strtolower((string) $previewDisposition));

        $downloadDisposition = $this->actingAs($owner)
            ->get(route('account.messages.attachment', [
                'conversation' => $conversation,
                'message' => $reply,
                'index' => 0,
                'download' => 1,
            ]))
            ->assertOk()
            ->headers
            ->get('content-disposition');

        $this->assertNotNull($downloadDisposition);
        $this->assertStringContainsString('attachment', strtolower((string) $downloadDisposition));
    }

    public function test_member_can_reply_with_attachment_only(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);

        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Inquiry',
            'last_message_at' => now(),
        ]);
        $conversation->participants()->attach($owner->id);

        $file = UploadedFile::fake()->create('quote.pdf', 120, 'application/pdf');

        $this->actingAs($owner)
            ->post(route('account.messages.reply', $conversation), [
                'body' => '',
                'attachments' => [$file],
            ])
            ->assertRedirect(route('account.messages.show', $conversation));

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conversation->id,
            'user_id' => $owner->id,
            'body' => '',
        ]);
    }
}
