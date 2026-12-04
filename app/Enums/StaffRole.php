<?php

namespace App\Enums;

enum StaffRole: string
{
    case Admin = 'admin';
    case StoriesEditor = 'stories_editor';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::StoriesEditor => 'Stories editor',
        };
    }
}
