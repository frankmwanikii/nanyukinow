<?php

namespace App\Notifications;

use App\Mail\PlanUpgradeReviewedMail;
use App\Models\PlanUpgrade;
use App\Support\Membership;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class PlanUpgradeReviewedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public PlanUpgrade $upgrade,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): PlanUpgradeReviewedMail
    {
        $email = (string) ($notifiable->email ?? '');

        return (new PlanUpgradeReviewedMail(
            upgrade: $this->upgrade,
            userName: (string) ($notifiable->name ?? ''),
        ))->to($email);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $approved = $this->upgrade->status === PlanUpgrade::STATUS_APPROVED;
        $label = Membership::label($this->upgrade->to_plan);

        return [
            'type' => 'plan_upgrade_reviewed',
            'title' => $approved ? "You're on {$label}" : 'Upgrade not approved',
            'body' => $approved
                ? "Your {$label} plan is active. Add more listings and enjoy stronger placement on Nanyuki Now."
                : ('We could not approve your upgrade to '.$label.'.'.($this->upgrade->admin_notes ? ' '.$this->upgrade->admin_notes : ' You can send a new request anytime.')),
            'action_url' => $approved ? route('account.index') : route('account.upgrade'),
            'action_label' => $approved ? 'Open account' : 'Try again',
            'upgrade_id' => $this->upgrade->id,
            'to_plan' => $this->upgrade->to_plan,
            'status' => $this->upgrade->status,
            'icon' => $approved ? 'sparkles' : 'alert',
            'sender_name' => 'Nanyuki Now',
            'sender_avatar' => '/images/logo.png',
        ];
    }
}
