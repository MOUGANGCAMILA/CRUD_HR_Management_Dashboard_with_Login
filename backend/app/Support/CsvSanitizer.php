<?php

namespace App\Support;

class CsvSanitizer
{
    public static function safe(?string $value): string
    {
        $value ??= '';

        return preg_match('/^[\t\r ]*[=+\-@]/', $value) === 1 ? "'".$value : $value;
    }
}