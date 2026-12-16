<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class DueReminder extends Notification
{
    /**
     * @param  list<string>  $lines
     */
    public function __construct(
        public array $lines,
        public string $reminderDate,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Due reminders',
            'message' => count($this->lines) === 1
                ? $this->lines[0]
                : count($this->lines).' items need attention',
            'lines' => $this->lines,
            'reminder_date' => $this->reminderDate,
        ];
    }
}
