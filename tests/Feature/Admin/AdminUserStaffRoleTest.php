<?php

namespace Tests\Feature\Admin;

use App\Enums\StaffRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserStaffRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_a_stories_editor(): void
    {
        $admin = $this->adminUser();

        $this->actingAsAdmin($admin)
            ->post(route('admin.users.store'), [
                'name' => 'Story Editor',
                'username' => 'storyeditor',
                'email' => 'storyeditor@example.com',
                'password' => 'password',
                'staff_role' => StaffRole::StoriesEditor->value,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('users', [
            'email' => 'storyeditor@example.com',
            'is_admin' => false,
            'staff_role' => StaffRole::StoriesEditor->value,
        ]);
    }

    public function test_admin_can_promote_member_to_stories_editor(): void
    {
        $admin = $this->adminUser();
        $member = User::factory()->create([
            'username' => 'plainmember',
            'is_admin' => false,
            'staff_role' => null,
        ]);

        $this->actingAsAdmin($admin)
            ->put(route('admin.users.update', $member), [
                'name' => $member->name,
                'username' => 'plainmember',
                'email' => $member->email,
                'phone' => $member->phone,
                'staff_role' => StaffRole::StoriesEditor->value,
            ])
            ->assertRedirect(route('admin.users.show', $member));

        $member->refresh();

        $this->assertFalse($member->is_admin);
        $this->assertSame(StaffRole::StoriesEditor, $member->staff_role);
        $this->assertTrue($member->canAccessAdmin());
        $this->assertTrue($member->canManageStories());
    }

    public function test_users_index_can_filter_stories_editors(): void
    {
        $admin = $this->adminUser();
        $editor = $this->storiesEditorUser(['name' => 'Only Editor']);
        User::factory()->create(['name' => 'Plain Member']);

        $this->actingAsAdmin($admin)
            ->get(route('admin.users.index', ['role' => 'stories_editor']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Users/Index')
                ->has('users.data', 1)
                ->where('users.data.0.id', $editor->id)
                ->where('users.data.0.role_label', 'Stories editor'));
    }
}
