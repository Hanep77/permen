<?php

namespace App\Enums;

enum JournalMood: string
{
    case Great = 'great';
    case Good = 'good';
    case Neutral = 'neutral';
    case Low = 'low';
    case Bad = 'bad';

    public function label(): string
    {
        return match ($this) {
            self::Great => 'Great',
            self::Good => 'Good',
            self::Neutral => 'Neutral',
            self::Low => 'Low',
            self::Bad => 'Bad',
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
