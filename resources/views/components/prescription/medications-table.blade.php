@props([
    'medications' => [],
])

<section>
    <div class="rx-section-head">
        <div class="rx-title-wrap">
            <span class="rx-emblem">℞</span>
            <div>
                <span class="rx-section-title">الوصفة الدوائية المعتمدة</span>
                <span class="rx-section-sub">Prescribed Medications & Dosage</span>
            </div>
        </div>
        @if(count($medications) > 0)
            <span class="rx-count-pill">
                {{ count($medications) }} {{ count($medications) === 1 ? 'صنف دوائي' : 'أصناف دوائية' }}
            </span>
        @endif
    </div>

    <div class="rx-table-wrap">
        <table class="rx-table">
            <thead>
                <tr>
                    <th style="width: 44px; text-align: center;">#</th>
                    <th style="width: 31%;">
                        الدواء والتركيز
                        <span class="th-en">Medication</span>
                    </th>
                    <th style="width: 26%;">
                        الجرعة والتكرار
                        <span class="th-en">Dosage & Frequency</span>
                    </th>
                    <th style="width: 16%;">
                        المدة
                        <span class="th-en">Duration</span>
                    </th>
                    <th style="width: 23%;">
                        طريقة الاستخدام
                        <span class="th-en">Instructions</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                @forelse($medications as $index => $med)
                    <tr>
                        <td style="text-align: center;">
                            <span class="med-index">{{ $index + 1 }}</span>
                        </td>
                        <td>
                            <span class="med-name">{{ $med['name'] }}</span>
                        </td>
                        <td>
                            @if($med['dosage'] !== '')
                                <span class="med-dose-badge">{{ $med['dosage'] }}</span>
                            @endif
                            @if($med['frequency'] !== '')
                                <span class="med-freq">{{ $med['frequency'] }}</span>
                            @endif
                            @if($med['dosage'] === '' && $med['frequency'] === '')
                                <span>—</span>
                            @endif
                        </td>
                        <td>
                            @if($med['duration'] !== '')
                                <span class="med-duration-pill">{{ $med['duration'] }}</span>
                            @else
                                <span>—</span>
                            @endif
                        </td>
                        <td>
                            <span class="med-instructions">
                                {{ $med['instructions'] !== '' ? $med['instructions'] : 'حسب إرشادات الطبيب' }}
                            </span>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="5" class="rx-empty-cell">
                            <div class="rx-empty-title">
                                فحص سريري واستشارة طبية معتمدة (لا تتطلب علاجاً دوائياً)
                            </div>
                            <div class="rx-empty-sub">
                                تمت معاينة الحالة السريرية وتقديم التوجيهات الطبية اللازمة. يُرجى الالتزام بإرشادات الطبيب الموضحة أدناه.
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</section>
