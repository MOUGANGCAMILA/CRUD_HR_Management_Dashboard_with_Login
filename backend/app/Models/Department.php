<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Department extends Model
{
    protected $table = 'departments';

    protected $primaryKey = 'department_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'int';

    protected $fillable = [
        'department_id',
        'department_name',
        'location',
        'annual_budget',
    ];

    protected function casts(): array
    {
        return [
            'department_id' => 'integer',
            'annual_budget' => 'decimal:2',
        ];
    }

    public function staff(): HasMany
    {
        return $this->hasMany(Staff::class, 'department_id', 'department_id');
    }
}
