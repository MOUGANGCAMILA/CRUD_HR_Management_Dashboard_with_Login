<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Staff extends Model
{
    protected $table = 'staff';

    protected $primaryKey = 'staff_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'int';

    protected $fillable = [
        'staff_id',
        'first_name',
        'last_name',
        'gender',
        'is_transgender',
        'department_id',
        'job_title',
        'salary',
        'hire_date',
        'manager_id',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'staff_id' => 'integer',
            'is_transgender' => 'boolean',
            'department_id' => 'integer',
            'salary' => 'decimal:2',
            'hire_date' => 'date:Y-m-d',
            'manager_id' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id', 'department_id');
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(self::class, 'manager_id', 'staff_id');
    }

    public function reports(): HasMany
    {
        return $this->hasMany(self::class, 'manager_id', 'staff_id');
    }
}
