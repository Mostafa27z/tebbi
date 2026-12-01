<?php

namespace App\Http\Requests\Doctor;

use Illuminate\Foundation\Http\FormRequest;

class StoreScheduleShiftRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'doctor' && $this->user()?->doctorProfile !== null;
    }

    public function rules(): array
    {
        return [
            'day_of_week' => ['required', 'integer', 'between:0,6'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'slot_duration_minutes' => ['required', 'integer', 'min:5', 'max:120'],
            'max_daily_patients' => ['required', 'integer', 'min:1', 'max:200'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'day_of_week.required' => 'يرجى اختيار اليوم.',
            'day_of_week.between' => 'اليوم المختار غير صالح.',
            'start_time.required' => 'وقت بداية الفترة مطلوب.',
            'start_time.date_format' => 'صيغة وقت البداية يجب أن تكون HH:MM.',
            'end_time.required' => 'وقت نهاية الفترة مطلوب.',
            'end_time.date_format' => 'صيغة وقت النهاية يجب أن تكون HH:MM.',
            'end_time.after' => 'يجب أن يكون وقت النهاية بعد وقت البداية.',
            'slot_duration_minutes.min' => 'الحد الأدنى لمدة الموعد 5 دقائق.',
            'slot_duration_minutes.max' => 'الحد الأقصى لمدة الموعد 120 دقيقة.',
            'max_daily_patients.min' => 'الحد الأدنى للمرضى هو 1.',
        ];
    }
}
