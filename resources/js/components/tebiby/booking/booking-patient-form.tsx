import React, { useState, useCallback, memo } from 'react';
import { User, CreditCard, Stethoscope, AlertCircle } from 'lucide-react';
import { InternationalPhoneInput } from '@/components/common/international-phone-input';

export interface PatientFormValues {
    patientName: string;
    patientNationalId: string;
    patientPhone: string;
    patientNotes: string;
}

interface BookingPatientFormProps {
    stepNumber?: number;
    initialValues: PatientFormValues;
    valuesRef: React.MutableRefObject<PatientFormValues>;
    errors: { [key: string]: string };
}

export const BookingPatientForm: React.FC<BookingPatientFormProps> = memo(function BookingPatientForm({
    initialValues,
    valuesRef,
    errors,
}) {
    const [patientName, setPatientName] = useState(
        () => valuesRef.current.patientName || initialValues.patientName
    );
    const [patientNationalId, setPatientNationalId] = useState(
        () => valuesRef.current.patientNationalId || initialValues.patientNationalId
    );
    const [patientPhone, setPatientPhone] = useState(
        () => valuesRef.current.patientPhone || initialValues.patientPhone
    );
    const [patientNotes, setPatientNotes] = useState(
        () => valuesRef.current.patientNotes || initialValues.patientNotes
    );

    const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPatientName(val);
        valuesRef.current.patientName = val;
    }, [valuesRef]);

    const handleNationalIdChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPatientNationalId(val);
        valuesRef.current.patientNationalId = val;
    }, [valuesRef]);

    const handlePhoneChange = useCallback((fullNum: string) => {
        setPatientPhone(fullNum);
        valuesRef.current.patientPhone = fullNum;
    }, [valuesRef]);

    const handleNotesChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPatientNotes(val);
        valuesRef.current.patientNotes = val;
    }, [valuesRef]);

    return (
        <section className="space-y-4">
            <div>
                <h4 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                    بيانات المريض وإصدار التذكرة
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                    ستُرسل التذكرة ورابط التتبع الحي للدور مباشرة على رقم الجوال المسجل
                </p>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 font-['Cairo']">
                        الاسم الثلاثي للمريض <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                            <User className="w-4 h-4" />
                        </div>
                        <input
                            type="text"
                            required
                            value={patientName}
                            onChange={handleNameChange}
                            placeholder="الاسم الثلاثي كما في الهوية"
                            className="w-full h-11 sm:h-12 pr-10 pl-4 rounded-xl border border-slate-200 hover:border-slate-300 text-xs sm:text-sm font-semibold bg-white focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 focus:outline-none transition-all"
                        />
                    </div>
                    {errors.name && (
                        <p className="text-[11px] text-red-500 font-bold mt-1.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.name}</span>
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 font-['Cairo']">
                            رقم الهوية الوطنية / الإقامة <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                <CreditCard className="w-4 h-4" />
                            </div>
                            <input
                                type="text"
                                required
                                value={patientNationalId}
                                onChange={handleNationalIdChange}
                                placeholder="10xxxxxxxx"
                                className="w-full h-11 sm:h-12 pr-10 pl-4 rounded-xl border border-slate-200 hover:border-slate-300 text-xs sm:text-sm font-mono text-left bg-white focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 focus:outline-none transition-all"
                                dir="ltr"
                            />
                        </div>
                        {errors.nid && (
                            <p className="text-[11px] text-red-500 font-bold mt-1.5 flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{errors.nid}</span>
                            </p>
                        )}
                    </div>

                    <InternationalPhoneInput
                        label="رقم الجوال (تنبيهات الواتساب)"
                        required
                        value={patientPhone}
                        onChange={handlePhoneChange}
                        error={errors.phone}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 font-['Cairo']">
                        ملاحظات أو أعراض طبية (اختياري)
                    </label>
                    <div className="relative">
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                            <Stethoscope className="w-4 h-4" />
                        </div>
                        <input
                            type="text"
                            value={patientNotes}
                            onChange={handleNotesChange}
                            placeholder="مثال: آلام في المفاصل منذ 3 أيام..."
                            className="w-full h-11 sm:h-12 pr-10 pl-4 rounded-xl border border-slate-200 hover:border-slate-300 text-xs sm:text-sm font-medium bg-white focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 focus:outline-none transition-all"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
});
