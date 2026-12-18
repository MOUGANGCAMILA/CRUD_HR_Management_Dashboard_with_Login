<?php

namespace Tests\Unit;

use App\Support\CsvSanitizer;
use PHPUnit\Framework\TestCase;

class CsvSanitizerTest extends TestCase
{
    public function test_normal_text_is_unchanged(): void
    {
        $this->assertSame('Engineering', CsvSanitizer::safe('Engineering'));
    }

    public function test_text_starting_with_equals_is_prefixed(): void
    {
        $this->assertSame("'=SUM(A1)", CsvSanitizer::safe('=SUM(A1)'));
    }

    public function test_null_becomes_empty_string(): void
    {
        $this->assertSame('', CsvSanitizer::safe(null));
    }
}