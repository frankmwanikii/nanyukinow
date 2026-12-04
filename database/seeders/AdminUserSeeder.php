<?php

namespace Database\Seeders;

use App\Enums\StaffRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@nanyukinow.co.ke'],
            [
                'name' => 'Site Admin',
                'username' => 'admin',
                'password' => Hash::make('ChangeMeNow!2026'),
                'is_admin' => true,
                'staff_role' => StaffRole::Admin,
                'email_verified_at' => now(),
            ],
        );
    }
}
