<?php

namespace Tests\Feature\Admin;

use App\Enums\StaffRole;
use App\Models\Story;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StoriesEditorAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_stories_editor_can_sign_in_and_lands_on_stories(): void
    {
        User::factory()->storiesEditor()->create([
            'email' => 'editor@example.com',
            'password' => 'password',
        ]);

        $this->post(route('admin.login.store'), [
            'login' => 'editor@example.com',
            'password' => 'password',
        ])->assertRedirect(route('admin.stories.index'));
    }

    public function test_stories_editor_can_manage_stories_but_not_other_admin_pages(): void
    {
        $editor = $this->storiesEditorUser();
        $story = Story::factory()->create();

        $this->actingAsAdmin($editor)
            ->get(route('admin.stories.index'))
            ->assertOk();

        $this->actingAsAdmin($editor)
            ->get(route('admin.stories.edit', $story))
            ->assertOk();

        $this->actingAsAdmin($editor)
            ->get(route('admin.story-categories.index'))
            ->assertOk();

        $this->actingAsAdmin($editor)
            ->get(route('admin.dashboard'))
            ->assertRedirect(route('admin.stories.index'));

        $this->actingAsAdmin($editor)
            ->get(route('admin.users.index'))
            ->assertRedirect(route('admin.stories.index'));

        $this->actingAsAdmin($editor)
            ->post(route('admin.users.store'), [
                'name' => 'Blocked',
                'email' => 'blocked@example.com',
                'password' => 'password',
                'staff_role' => 'admin',
            ])
            ->assertForbidden();
    }

    public function test_stories_editor_can_create_a_story(): void
    {
        $editor = $this->storiesEditorUser();

        $this->actingAsAdmin($editor)
            ->post(route('admin.stories.store'), [
                'title' => 'Editor story',
                'slug' => 'editor-story',
                'is_published' => false,
                'is_featured' => false,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('stories', [
            'title' => 'Editor story',
            'slug' => 'editor-story',
            'user_id' => $editor->id,
        ]);
    }

    public function test_member_still_cannot_access_admin(): void
    {
        $member = User::factory()->create([
            'is_admin' => false,
            'staff_role' => null,
        ]);

        $this->actingAsAdmin($member)
            ->get(route('admin.stories.index'))
            ->assertRedirect(route('admin.login'));
    }

    public function test_full_admin_still_reaches_dashboard(): void
    {
        $admin = $this->adminUser();

        $this->assertSame(StaffRole::Admin, $admin->staff_role);

        $this->actingAsAdmin($admin)
            ->get(route('admin.dashboard'))
            ->assertOk();
    }
}
