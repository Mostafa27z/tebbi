import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { Modal } from '@/components/common';
import {
    Pill,
    Plus,
    Trash2,
    Save,
    Stethoscope,
    Sparkles,
    User,
    Phone,
    Ticket,
    Activity,
    FileText,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';

interface MedicationItem {
    id: string;
    name: string;
    dose: string;
    frequency: string;
    duration: string;
    instructions: string;
}

interface PrescriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentSession: any;
}

const PRESET_DIAGNOSES = [
    'فحص سريري واستشارة دورية',
    'التهاب لثة حاد',
    'تسوس أسنان ونخر سطحي',
    'علاج جذور وعصب',
    'تنظيف وتلميع جير الأسنان',
    'نزلة معوية حادة',
    'التهاب حاد بالجهاز التنفسي العلوي',
    'فحص طبي روتيني ومتابعة',
];

const PRESET_DRUGS = [
    'Augmentin 1g (أوجمنتين)',
    'Panadol Extra (بنادول إكسترا)',
    'Cataflam 50mg (كتافلام)',
    'Brufen 400mg (بروفين)',
    'Flagyl 500mg (فلاجيل)',
    'Amoxicillin 500mg',
    'Omeprazole 20mg',
    'غسول فم مطهر (Chlorhexidine)',
];

const PRESET_DOSES = ['قرص واحد', 'قرصين', 'كبسولة واحدة', '5 مل (ملعقة)', '10 مل', 'بخّة واحدة'];

const PRESET_FREQUENCIES = [
    'مرتين يومياً (كل 12 ساعة)',
    '3 مرات يومياً (كل 8 ساعات)',
    'مرة واحدة يومياً',
    'عند اللزوم / الألم',
    'قبل النوم مباشرة',
];

const PRESET_DURATIONS = ['3 أيام', '5 أيام', 'أسبوع (7 أيام)', '10 أيام', 'أسبوعين', 'حتى انتهاء العبوة'];

const PRESET_INSTRUCTIONS = [
    'بعد الأكل مباشرة',
    'قبل الأكل بـ 30 دقيقة',
    'مع وجبة الطعام',
    'على معدة فارغة',
    'مع كمية وفيرة من الماء',
];

const PRESET_ADVICE = [
    'الراحة التامة وتجنب الإجهاد البدني الشاق.',
    'الإكثار من شرب السوائل والماء الدافئ.',
    'المضمضة بالماء والملح 3 مرات يومياً بعد الوجبات.',
    'تجنب الأطعمة والمشروبات الساخنة والباردة جداً لمدة 48 ساعة.',
    'الالتزام بإنهاء كورس العلاج كاملاً وعدم إيقافه مبكراً حتى لو زال الألم.',
    'مراجعة العيادة فوراً في حال استمرار الألم أو ظهور أي تورم.',
];

const createEmptyMedication = (): MedicationItem => ({
    id: `med_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    name: '',
    dose: '',
    frequency: '',
    duration: '',
    instructions: '',
});

export const PrescriptionModal: React.FC<PrescriptionModalProps> = React.memo(({
    isOpen,
    onClose,
    currentSession,
}) => {
    const [diagnosis, setDiagnosis] = useState('');
    const [notes, setNotes] = useState('');
    const [medications, setMedications] = useState<MedicationItem[]>([createEmptyMedication()]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setDiagnosis('');
            setNotes('');
            setMedications([createEmptyMedication()]);
            setSubmitting(false);
        }
    }, [isOpen]);

    if (!currentSession) return null;

    const ticketNumber =
        currentSession.queueTicket?.ticket_number ||
        currentSession.ticket_number ||
        currentSession.queue_ticket?.ticket_number ||
        1;

    const patientName = currentSession.patient?.name || 'المريض';
    const patientPhone = currentSession.patient?.phone || '';
    const serviceName = currentSession.service_name || currentSession.doctor_service?.name_ar || 'عيادة عامة';

    const handleAddMedication = () => {
        setMedications((prev) => [...prev, createEmptyMedication()]);
    };

    const handleRemoveMedication = (id: string) => {
        setMedications((prev) => {
            const filtered = prev.filter((m) => m.id !== id);
            return filtered.length > 0 ? filtered : [createEmptyMedication()];
        });
    };

    const handleUpdateMedication = (id: string, field: keyof MedicationItem, value: string) => {
        setMedications((prev) =>
            prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
        );
    };

    const handleAddAdviceNote = (adviceText: string) => {
        setNotes((prev) => {
            const trimmed = prev.trim();
            if (!trimmed) return adviceText;
            if (trimmed.includes(adviceText)) return trimmed;
            return `${trimmed}\n• ${adviceText}`;
        });
    };

    const submitConsultation = (withPrescription: boolean) => {
        setSubmitting(true);

        const validMeds = withPrescription
            ? medications
                  .filter((m) => m.name.trim() !== '')
                  .map((m) => ({
                      name: m.name.trim(),
                      dose: m.dose.trim(),
                      frequency: m.frequency.trim(),
                      duration: m.duration.trim(),
                      instructions: m.instructions.trim(),
                  }))
            : [];

        const defaultDiag = withPrescription ? 'فحص سريري وعلاج تحفظي' : 'فحص سريري واستشارة دورية';
        const defaultNotes = withPrescription
            ? 'تم إنهاء المعالجة وتقديم إرشادات العناية الطبية للمريض.'
            : 'استشارة وفحص سريري لا تتطلب علاجاً دوائياً.';

        router.post(
            `/doctor/appointments/${currentSession.id}/consultation`,
            {
                diagnosis: diagnosis.trim() || defaultDiag,
                notes: notes.trim() || defaultNotes,
                medications: validMeds,
            },
            {
                onFinish: () => {
                    setSubmitting(false);
                    onClose();
                },
            }
        );
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-200">
                        <Pill className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-900 font-['Cairo']">
                            الوصفة الطبية وإنهاء الكشف الطبي
                        </h3>
                        <p className="text-xs text-slate-500 font-normal">
                            إتمام الزيارة واعتماد التقرير السريري والأدوية الموصوفة
                        </p>
                    </div>
                </div>
            }
            maxWidth="3xl"
        >
            <div className="space-y-6 pt-2 font-['Tajawal'] text-right" dir="rtl">
                {/* Patient Summary Strip */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-sm flex items-center justify-center shadow-sm">
                            #{ticketNumber}
                        </div>
                        <div>
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                                <span>{patientName}</span>
                                <span className="text-[11px] font-normal text-slate-500">
                                    ({currentSession.booking_reference})
                                </span>
                            </div>
                            <div className="text-slate-500 flex items-center gap-2 text-[11px] mt-0.5">
                                <span className="text-blue-700 font-bold">{serviceName}</span>
                                {patientPhone && (
                                    <>
                                        <span>•</span>
                                        <span dir="ltr">{patientPhone}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 font-bold text-[11px] flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>داخل غرفة الفحص</span>
                    </div>
                </div>

                {/* Section 1: Clinical Diagnosis */}
                <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-800 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                            <Stethoscope className="w-4 h-4 text-blue-600" />
                            <span>التشخيص الطبي السريري (Clinical Diagnosis)</span>
                            <span className="text-rose-500">*</span>
                        </span>
                        <span className="text-[11px] font-normal text-slate-400">انقر على اقتراح لتحديده فوراً</span>
                    </label>
                    <input
                        type="text"
                        required
                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                        placeholder="اكتب التشخيص السريري المعتمد..."
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                    />
                    {/* Diagnosis Quick Suggestion Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {PRESET_DIAGNOSES.map((diag) => (
                            <button
                                key={diag}
                                type="button"
                                onClick={() => setDiagnosis(diag)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                                    diagnosis === diag
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                        : 'bg-white hover:bg-blue-50 text-slate-700 border-slate-200 hover:border-blue-300'
                                }`}
                            >
                                {diag}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Section 2: Structured Dynamic Medications ("ينزل تيب تيب تيب") */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Pill className="w-4 h-4 text-emerald-600" />
                            <span>الأصناف الدوائية والجرعات المعتمدة (Prescription Medications)</span>
                        </label>
                        <button
                            type="button"
                            onClick={handleAddMedication}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>إضافة دواء آخر للوصفة</span>
                        </button>
                    </div>

                    <div className="space-y-4">
                        {medications.map((med, index) => (
                            <div
                                key={med.id}
                                className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3.5 transition-all hover:border-emerald-300 hover:bg-white"
                            >
                                <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                                            {index + 1}
                                        </span>
                                        <span className="text-xs font-bold text-slate-800">
                                            {med.name ? med.name : `صنف دوائي #${index + 1}`}
                                        </span>
                                    </div>

                                    {medications.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveMedication(med.id)}
                                            className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                            title="حذف هذا الدواء"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>حذف</span>
                                        </button>
                                    )}
                                </div>

                                {/* Medication Name Input + Quick Presets */}
                                <div className="space-y-1.5">
                                    <div className="text-[11px] font-bold text-slate-600">
                                        اسم الدواء والتركيز (Medication Name):
                                    </div>
                                    <input
                                        type="text"
                                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none"
                                        placeholder="مثال: Augmentin 1g أو Panadol Extra أو كتافلام..."
                                        value={med.name}
                                        onChange={(e) => handleUpdateMedication(med.id, 'name', e.target.value)}
                                    />
                                    {/* Quick Drug Chips */}
                                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                        {PRESET_DRUGS.map((drug) => (
                                            <button
                                                key={drug}
                                                type="button"
                                                onClick={() => handleUpdateMedication(med.id, 'name', drug)}
                                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                                                    med.name === drug
                                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                                        : 'bg-white hover:bg-emerald-50 text-slate-600 border-slate-200 hover:border-emerald-300'
                                                }`}
                                            >
                                                {drug}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Detailed Specs Grid: Dose, Frequency, Duration, Instructions */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                                    {/* 1. Dose */}
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-600 block">
                                            الجرعة (Dosage):
                                        </span>
                                        <input
                                            type="text"
                                            className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:border-emerald-500 outline-none"
                                            placeholder="مثال: قرص واحد"
                                            value={med.dose}
                                            onChange={(e) => handleUpdateMedication(med.id, 'dose', e.target.value)}
                                        />
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                            {PRESET_DOSES.slice(0, 3).map((d) => (
                                                <button
                                                    key={d}
                                                    type="button"
                                                    onClick={() => handleUpdateMedication(med.id, 'dose', d)}
                                                    className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-white hover:bg-emerald-50 text-slate-600 border border-slate-200 cursor-pointer"
                                                >
                                                    {d}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 2. Frequency */}
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-600 block">
                                            التكرار (Frequency):
                                        </span>
                                        <input
                                            type="text"
                                            className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:border-emerald-500 outline-none"
                                            placeholder="مثال: مرتين يومياً"
                                            value={med.frequency}
                                            onChange={(e) =>
                                                handleUpdateMedication(med.id, 'frequency', e.target.value)
                                            }
                                        />
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                            {PRESET_FREQUENCIES.slice(0, 2).map((f) => (
                                                <button
                                                    key={f}
                                                    type="button"
                                                    onClick={() => handleUpdateMedication(med.id, 'frequency', f)}
                                                    className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-white hover:bg-emerald-50 text-slate-600 border border-slate-200 cursor-pointer"
                                                >
                                                    {f.split('(')[0].trim()}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 3. Duration */}
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-600 block">
                                            المدة (Duration):
                                        </span>
                                        <input
                                            type="text"
                                            className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:border-emerald-500 outline-none"
                                            placeholder="مثال: 5 أيام"
                                            value={med.duration}
                                            onChange={(e) =>
                                                handleUpdateMedication(med.id, 'duration', e.target.value)
                                            }
                                        />
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                            {PRESET_DURATIONS.slice(0, 3).map((dur) => (
                                                <button
                                                    key={dur}
                                                    type="button"
                                                    onClick={() => handleUpdateMedication(med.id, 'duration', dur)}
                                                    className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-white hover:bg-emerald-50 text-slate-600 border border-slate-200 cursor-pointer"
                                                >
                                                    {dur.split('(')[0].trim()}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 4. Instructions */}
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-bold text-slate-600 block">
                                            التعليمات (Instructions):
                                        </span>
                                        <input
                                            type="text"
                                            className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:border-emerald-500 outline-none"
                                            placeholder="مثال: بعد الأكل"
                                            value={med.instructions}
                                            onChange={(e) =>
                                                handleUpdateMedication(med.id, 'instructions', e.target.value)
                                            }
                                        />
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                            {PRESET_INSTRUCTIONS.slice(0, 2).map((ins) => (
                                                <button
                                                    key={ins}
                                                    type="button"
                                                    onClick={() => handleUpdateMedication(med.id, 'instructions', ins)}
                                                    className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-white hover:bg-emerald-50 text-slate-600 border border-slate-200 cursor-pointer"
                                                >
                                                    {ins}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Section 3: Doctor Advice and Instructions */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-black text-slate-800 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-amber-600" />
                            <span>تعليمات وتوصيات الطبيب للمريض (Doctor Notes & Advice)</span>
                        </span>
                        <span className="text-[11px] font-normal text-slate-400">انقر لإضافة نصيحة للملاحظات</span>
                    </label>
                    <textarea
                        rows={2}
                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none transition-all leading-relaxed"
                        placeholder="إرشادات ما بعد الكشف الطبي والراحة..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                    {/* Quick Advice Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {PRESET_ADVICE.map((adv) => (
                            <button
                                key={adv}
                                type="button"
                                onClick={() => handleAddAdviceNote(adv)}
                                className="px-2.5 py-1 rounded-xl text-[10.5px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 transition-colors cursor-pointer"
                            >
                                + {adv.slice(0, 38)}...
                            </button>
                        ))}
                    </div>
                </div>

                {/* Footer Action Buttons: How Doctor Finishes Consultation */}
                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                        إلغاء النافذة
                    </button>

                    <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                        {/* Option B: End Consultation Only (No Drugs) */}
                        <button
                            type="button"
                            onClick={() => submitConsultation(false)}
                            disabled={submitting}
                            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                            title="إنهاء الكشف كاستشارة أو فحص سريري فقط دون إدراج أدوية بالروشتة"
                        >
                            <Stethoscope className="w-4 h-4 text-slate-600" />
                            <span>إنهاء الكشف فقط (استشارة بدون أدوية)</span>
                        </button>

                        {/* Option A: Confirm Prescription & End Consultation */}
                        <button
                            type="button"
                            onClick={() => submitConsultation(true)}
                            disabled={submitting}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer disabled:opacity-50"
                            title="اعتماد الوصفة الطبية رسمياً وإرسالها وإنهاء الكشف"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{submitting ? 'جارٍ الاعتماد وإنهاء الكشف...' : 'اعتماد الوصفة الطبية وإنهاء الكشف'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
});

PrescriptionModal.displayName = 'PrescriptionModal';
