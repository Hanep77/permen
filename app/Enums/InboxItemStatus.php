<?php

namespace App\Enums;

enum InboxItemStatus: string
{
    case Unread = 'unread';
    case Processed = 'processed';

    public function label(): string
    {
        return match ($this) {
            self::Unread => 'Unread',
            self::Processed => 'Processed',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
