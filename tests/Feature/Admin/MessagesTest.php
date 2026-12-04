<?php

namespace Tests\Feature\Admin;

use App\Mail\AdminBroadcastMail;
use App\Models\Category;
use App\Models\CommunicationCampaign;
use App\Models\CommunicationLog;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Message;
use App\Models\NewsletterSubscriber;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class MessagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_view_admin_messages(): void
    {
        $this->get(route('admin.messages.index'))
            ->assertRedirect();
    }

    public function test_member_cannot_view_admin_messages(): void
    {
        $member = User::factory()->create(['is_admin' => false]);

        $this->actingAs($member)
            ->get(route('admin.messages.index'))
            ->assertRedirect(route('admin.login'));
    }

    public function test_admin_can_view_messages_inbox(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $owner = User::factory()->create();
        $category = Category::query()->create([
            'name' => 'Stays',
            'slug' => 'stays-'.uniqid(),
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Lodge',
            'slug' => 'lodge-'.uniqid(),
            'status' => 'published',
            'tier' => 'free',
            'is_published' => true,
        ]);
        $conversation = Conversation::query()->create([
            'listing_id' => $listing->id,
            'subject' => 'Weekend availability',
            'admin_status' => 'new',
            'last_message_at' => now(),
        ]);
        Message::query()->create([
            'conversation_id' => $conversation->id,
            'guest_name' => 'Jane',
            'guest_email' => 'jane@example.com',
            'body' => 'Is this free Saturday?',
        ]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.messages.index', ['folder' => 'inbox']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Messages/Index')
                ->where('folder', 'inbox')
                ->has('messages.data', 1)
                ->where('messages.data.0.name', 'Jane')
                ->has('counts'));
    }

    public function test_admin_can_broadcast_email_to_all_members(): void
    {
        Mail::fake();

        $admin = User::factory()->create([
            'is_admin' => true,
            'email' => 'admin@example.com',
        ]);
        User::factory()->create(['email' => 'member@example.com', 'name' => 'Member One']);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'intent' => 'send',
                'mode' => 'audience',
                'channel' => 'email',
                'audience' => 'all_members',
                'subject' => 'Weekend picks',
                'body' => "Hello from Nanyuki Now.\n\nSee you soon.",
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']));

        Mail::assertSent(AdminBroadcastMail::class, 2);

        $this->assertDatabaseHas('communication_campaigns', [
            'user_id' => $admin->id,
            'channel' => 'email',
            'audience' => 'all_members',
            'subject' => 'Weekend picks',
            'status' => CommunicationCampaign::STATUS_SENT,
            'recipient_count' => 2,
            'sent_count' => 2,
        ]);

        $this->assertSame(2, CommunicationLog::query()->count());
    }

    public function test_admin_can_send_email_to_a_single_address(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'intent' => 'send',
                'mode' => 'single',
                'channel' => 'email',
                'to_email' => 'urbanpulsed@gmail.com',
                'to_name' => 'Urban Pulse',
                'subject' => 'Testing the admin emails',
                'body' => '<p>Hello <strong>there</strong></p>',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']));

        Mail::assertSent(AdminBroadcastMail::class, function (AdminBroadcastMail $mail) {
            return $mail->hasTo('urbanpulsed@gmail.com')
                && $mail->subjectLine === 'Testing the admin emails'
                && str_contains($mail->bodyText, '<strong>there</strong>');
        });

        $this->assertDatabaseHas('communication_logs', [
            'recipient_email' => 'urbanpulsed@gmail.com',
            'recipient_name' => 'Urban Pulse',
            'subject' => 'Testing the admin emails',
            'status' => 'sent',
        ]);
    }

    public function test_admin_can_broadcast_to_newsletter_subscribers(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['is_admin' => true]);
        NewsletterSubscriber::query()->create([
            'email' => 'fan@example.com',
            'subscribed_at' => now(),
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'intent' => 'send',
                'mode' => 'audience',
                'channel' => 'email',
                'audience' => 'newsletter',
                'subject' => 'Insider update',
                'body' => 'Fresh stays this week.',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']));

        Mail::assertSent(AdminBroadcastMail::class, function (AdminBroadcastMail $mail) {
            return $mail->hasTo('fan@example.com')
                && $mail->subjectLine === 'Insider update';
        });

        $this->assertDatabaseHas('communication_logs', [
            'recipient_email' => 'fan@example.com',
            'subject' => 'Insider update',
            'status' => 'sent',
        ]);
    }

    public function test_sms_broadcast_preserves_the_message_when_mobitech_is_not_configured(): void
    {
        SiteSetting::query()->whereIn('key', [
            'mobitech_api_key',
            'mobitech_sender_name',
            'mobitech_service_id',
            'mobitech_base_url',
        ])->delete();
        SiteSetting::forgetCache();
        config([
            'services.mobitech.api_key' => null,
            'services.mobitech.sender_name' => null,
        ]);
        Http::preventStrayRequests();
        Mail::fake();

        $admin = User::factory()->create(['is_admin' => true]);
        User::factory()->create([
            'email' => 'mobile@example.com',
            'phone' => '0712345678',
        ]);

        $this->actingAsAdmin($admin)
            ->from(route('admin.messages.index', ['folder' => 'compose']))
            ->post(route('admin.messages.store'), [
                'intent' => 'send',
                'mode' => 'audience',
                'channel' => 'sms',
                'audience' => 'all_members',
                'subject' => 'Flash offer',
                'body' => '20% off stays this weekend',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'compose']))
            ->assertSessionHas('error', 'Mobitech SMS is missing an API key or sender ID.')
            ->assertSessionHas('_old_input.body', '20% off stays this weekend');

        Mail::assertNothingSent();
        Http::assertNothingSent();
        $this->assertDatabaseCount('communication_campaigns', 0);
    }

    public function test_admin_can_send_sms_to_one_mobile_number(): void
    {
        $this->configureMobitech();
        Http::fake([
            'https://sms.example.test/sms/sendsms' => Http::response([
                ['status_code' => '1000', 'message_id' => 123],
            ]),
        ]);
        $admin = User::factory()->create(['is_admin' => true]);
        $member = User::factory()->create([
            'name' => 'Amina Otieno',
            'phone' => '0712 345 678',
        ]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.messages.index', ['folder' => 'compose', 'compose' => 'sms']))
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Messages/Index')
                ->where('composeMode', 'sms')
                ->has('contacts')
                ->where(
                    'contacts',
                    fn ($contacts) => collect($contacts)->contains(
                        fn ($contact) => (int) $contact['id'] === $member->id
                            && $contact['phone'] === '0712 345 678',
                    ),
                ));

        $this->post(route('admin.messages.store'), [
            'mode' => 'single',
            'channel' => 'sms',
            'to_phone' => '0712 345 678',
            'to_name' => 'Amina Otieno',
            'subject' => 'Internal reference',
            'body' => "Fish & chips\nVisit https://example.com/?a=1&b=2",
        ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']))
            ->assertSessionHas('success', 'Mobitech accepted 1 of 1 SMS submissions.');

        Http::assertSentCount(1);
        Http::assertSent(fn (Request $request): bool => $request->method() === 'POST'
            && $request->url() === 'https://sms.example.test/sms/sendsms'
            && $request->hasHeader('h_api_key', 'fake-mobitech-key')
            && $request->data() === [
                'mobile' => '+254712345678',
                'response_type' => 'json',
                'sender_name' => 'FULL_CIRCLE',
                'service_id' => 0,
                'message' => "Fish & chips\nVisit https://example.com/?a=1&b=2",
            ]);
        $this->assertDatabaseHas('communication_logs', [
            'channel' => 'sms',
            'recipient_name' => 'Amina Otieno',
            'status' => 'sent',
        ]);
        $this->assertDatabaseHas('communication_campaigns', [
            'channel' => 'sms',
            'status' => CommunicationCampaign::STATUS_SENT,
            'recipient_count' => 1,
            'sent_count' => 1,
            'failed_count' => 0,
        ]);
    }

    #[TestWith([null, 'Enter a mobile number.'])]
    #[TestWith(['invalid0712345678', 'Enter a valid Kenyan mobile number.'])]
    public function test_single_sms_requires_a_valid_mobile_number(?string $phone, string $error): void
    {
        $this->configureMobitech();
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'mode' => 'single',
                'channel' => 'sms',
                'to_phone' => $phone,
                'subject' => 'Internal reference',
                'body' => 'Hello',
            ])
            ->assertSessionHasErrors(['to_phone' => $error]);

        Http::assertNothingSent();
        $this->assertDatabaseCount('communication_campaigns', 0);
    }

    #[TestWith(['rejected'])]
    #[TestWith(['connection'])]
    public function test_sms_is_logged_as_failed_when_acceptance_is_unconfirmed(string $failure): void
    {
        $this->configureMobitech();
        Http::fake([
            'https://sms.example.test/sms/sendsms' => $failure === 'connection'
                ? Http::failedConnection()
                : Http::response([['status_code' => '1001']]),
        ]);
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'mode' => 'single',
                'channel' => 'sms',
                'to_phone' => '+254112345678',
                'subject' => 'Internal reference',
                'body' => 'Hello',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']));

        $error = session('error');
        $this->assertIsString($error);
        $this->assertStringStartsWith('Mobitech accepted 0 of 1 SMS submissions.', $error);

        $this->assertDatabaseHas('communication_campaigns', [
            'channel' => 'sms',
            'status' => CommunicationCampaign::STATUS_FAILED,
            'sent_count' => 0,
            'failed_count' => 1,
        ]);
        $this->assertDatabaseHas('communication_logs', [
            'channel' => 'sms',
            'recipient_name' => '+254112345678',
            'status' => 'failed',
        ]);
    }

    public function test_sms_broadcast_deduplicates_mobile_numbers_and_tracks_partial_acceptance(): void
    {
        $this->configureMobitech();
        Http::fake([
            'https://sms.example.test/sms/sendsms' => Http::sequence()
                ->push([['status_code' => 1000]])
                ->pushStatus(503),
        ]);
        $admin = User::factory()->create(['is_admin' => true, 'phone' => null]);
        User::factory()->create(['name' => 'First', 'phone' => '0712345678']);
        User::factory()->create(['name' => 'Duplicate', 'phone' => '254712345678']);
        User::factory()->create(['name' => 'Second', 'phone' => '0112345678']);
        User::factory()->create(['phone' => 'invalid']);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'mode' => 'audience',
                'channel' => 'sms',
                'audience' => 'all_members',
                'subject' => 'Internal reference',
                'body' => '<p>Hello <strong>there</strong></p>',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'sent']))
            ->assertSessionHas('success', 'Mobitech accepted 1 of 2 SMS submissions.');

        Http::assertSentCount(2);
        Http::assertSent(fn (Request $request): bool => $request['mobile'] === '+254712345678'
            && $request['message'] === 'Hello there');
        $this->assertDatabaseHas('communication_campaigns', [
            'channel' => 'sms',
            'status' => CommunicationCampaign::STATUS_PARTIAL,
            'recipient_count' => 2,
            'sent_count' => 1,
            'failed_count' => 1,
        ]);
    }

    public function test_admin_can_save_draft(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.messages.store'), [
                'intent' => 'draft',
                'mode' => 'audience',
                'channel' => 'email',
                'audience' => 'newsletter',
                'subject' => 'Draft subject',
                'body' => 'Draft body',
            ])
            ->assertRedirect(route('admin.messages.index', ['folder' => 'drafts']));

        $this->assertDatabaseHas('communication_campaigns', [
            'subject' => 'Draft subject',
            'status' => CommunicationCampaign::STATUS_DRAFT,
        ]);
    }

    private function configureMobitech(): void
    {
        SiteSetting::query()->whereIn('key', [
            'mobitech_api_key',
            'mobitech_sender_name',
            'mobitech_service_id',
            'mobitech_base_url',
        ])->delete();
        SiteSetting::forgetCache();

        config([
            'services.mobitech.api_key' => 'fake-mobitech-key',
            'services.mobitech.sender_name' => 'FULL_CIRCLE',
            'services.mobitech.service_id' => 0,
            'services.mobitech.base_url' => 'https://sms.example.test',
        ]);
        Http::preventStrayRequests();
    }
}
