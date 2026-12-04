<?php

namespace App\Models;

use App\Enums\StaffRole;
use App\Notifications\ResetPasswordNotification;
use App\Notifications\VerifyEmailCodeNotification;
use App\Support\EmailVerificationCode;
use App\Support\Membership;
use Database\Factories\UserFactory;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailTrait;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Passkeys\Contracts\PasskeyUser;
use Laravel\Passkeys\PasskeyAuthenticatable;

#[Fillable([
    'name',
    'username',
    'email',
    'phone',
    'avatar_url',
    'password',
    'email_verified_at',
    'phone_verified_at',
    'is_admin',
    'staff_role',
    'plan',
    'plan_started_at',
    'plan_expires_at',
    'plan_is_trial',
    'premium_trial_claimed_at',
    'trial_banner_dismissed_at',
    'scheduled_plan',
    'scheduled_plan_days',
    'scheduled_plan_at',
    'last_paid_plan',
    'plan_renewal_reminder_7d_sent_at',
    'plan_renewal_reminder_3d_sent_at',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, MustVerifyEmailTrait, Notifiable, PasskeyAuthenticatable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'staff_role' => StaffRole::class,
            'plan_started_at' => 'datetime',
            'plan_expires_at' => 'datetime',
            'plan_is_trial' => 'boolean',
            'premium_trial_claimed_at' => 'datetime',
            'trial_banner_dismissed_at' => 'datetime',
            'scheduled_plan_days' => 'integer',
            'scheduled_plan_at' => 'datetime',
            'plan_renewal_reminder_7d_sent_at' => 'datetime',
            'plan_renewal_reminder_3d_sent_at' => 'datetime',
        ];
    }

    public function hasVerifiedPhone(): bool
    {
        return $this->phone_verified_at !== null && filled($this->phone);
    }

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            if (! filled($user->plan)) {
                $user->plan = Membership::FREE;
            }
            if ($user->plan_started_at === null) {
                $user->plan_started_at = now();
            }
        });
    }

    public function conversations(): BelongsToMany
    {
        return $this->belongsToMany(Conversation::class, 'conversation_participants')
            ->withPivot('last_read_at')
            ->withTimestamps();
    }

    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class);
    }

    public function listingReviews(): HasMany
    {
        return $this->hasMany(ListingReview::class);
    }

    public function bookmarkedListings(): BelongsToMany
    {
        return $this->belongsToMany(Listing::class, 'listing_bookmarks')
            ->withTimestamps()
            ->orderByPivot('created_at', 'desc');
    }

    public function stories(): HasMany
    {
        return $this->hasMany(Story::class);
    }

    public function planUpgrades(): HasMany
    {
        return $this->hasMany(PlanUpgrade::class);
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class);
    }

    public function isAdmin(): bool
    {
        return (bool) $this->is_admin;
    }

    public function isStoriesEditor(): bool
    {
        return $this->staff_role === StaffRole::StoriesEditor;
    }

    public function canAccessAdmin(): bool
    {
        return $this->isAdmin() || $this->isStoriesEditor();
    }

    public function canManageStories(): bool
    {
        return $this->isAdmin() || $this->isStoriesEditor();
    }

    public function staffRoleValue(): ?string
    {
        return $this->staff_role?->value;
    }

    public function staffRoleLabel(): string
    {
        if ($this->isStoriesEditor()) {
            return StaffRole::StoriesEditor->label();
        }

        if ($this->isAdmin()) {
            return StaffRole::Admin->label();
        }

        return 'Member';
    }

    public function getRouteKeyName(): string
    {
        return 'username';
    }

    public function resolveRouteBinding($value, $field = null): ?static
    {
        $field ??= $this->getRouteKeyName();

        $user = static::query()->where($field, $value)->first();

        if ($user) {
            return $user;
        }

        // Legacy / missing-username URLs: /admin/users/6
        if (ctype_digit((string) $value)) {
            return static::query()->whereKey($value)->first();
        }

        return null;
    }

    public function planIsExpired(): bool
    {
        if ($this->plan_expires_at === null) {
            return false;
        }

        return $this->plan_expires_at->isPast();
    }

    public function effectivePlan(): string
    {
        if ($this->planIsExpired()) {
            return Membership::FREE;
        }

        return Membership::normalize($this->plan);
    }

    public function sendPasswordResetNotification(mixed $token): void
    {
        $this->notify(new ResetPasswordNotification((string) $token));
    }

    public function sendEmailVerificationNotification(): void
    {
        $code = EmailVerificationCode::issue($this);

        $this->notify(new VerifyEmailCodeNotification($code));
    }
}
