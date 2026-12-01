<?php

namespace App\Http\Requests\Patient;

use Illuminate\Foundation\Http\FormRequest;

class StoreDoctorReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user();
    }

    public function rules(): array
    {
        return [
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:600'],
        ];
    }

    public function messages(): array
    {
        return [
            'rating.required' => 'يرجى اختيار عدد النجوم للتقييم (من 1 إلى 5).',
            'rating.integer' => 'التقييم يجب أن يكون رقماً صحيحاً.',
            'rating.between' => 'التقييم يجب أن يكون بين 1 و 5 نجوم.',
            'comment.max' => 'التعليق يجب ألا يتجاوز 600 حرف.',
        ];
    }
}
