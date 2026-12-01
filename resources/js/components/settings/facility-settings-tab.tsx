import React, { useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Building2,
    Hospital,
    Camera,
    Upload,
    Trash2,
    Check,
    RefreshCw,
    MapPin,
    Phone,
    ShieldCheck,
    FileText,
    ExternalLink,
    AlertCircle,
} from 'lucide-react';
import { SurfaceCard } from '@/components/common/surface-card';
import { LoadingButton } from '@/components/common/loading-button';
import { FormInput } from '@/components/common/form-input';
import { InternationalPhoneInput } from '@/components/common/international-phone-input';
import { CustomSelect } from '@/components/common/custom-select';
import { notify } from '@/components/common/toast';
import { cn } from '@/lib/utils';

export interface ManagedFacility {
    id: number;
    name: string;
    branch_name?: string | null;
    type: 'hospital' | 'clinic' | string;
    moh_license_no?: string | null;
    city: string;
    district?: string | null;
    address?: string | null;
    phone?: string | null;
    map_url?: string | null;
    logo_url?: string | null;
    is_active?: boolean;
    group?: { id: number; name_ar: string } | null;
    [key: string]: any;
}

interface FacilitySettingsTabProps {
    facilities: ManagedFacility[];
    currentFacility: ManagedFacility | null;
    canManage: boolean;
}

export const FacilitySettingsTab: React.FC<FacilitySettingsTabProps> = ({
    facilities = [],
    currentFacility,
    canManage,
}) => {
    const activeFacility = currentFacility || facilities[0] || null;

    // Logo Upload State
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
    const [isUploadingLogo, setIsUploadingLogo] = useState(false);
    const [isDeletingLogo, setIsDeletingLogo] = useState(false);
    const [dragActive, setDragActive] = useState(false);

    // Facility Details Form State
    const [formData, setFormData] = useState({
        name: activeFacility?.name || '',
        branch_name: activeFacility?.branch_name || '',
        type: activeFacility?.type || 'clinic',
        moh_license_no: activeFacility?.moh_license_no || '',
        city: activeFacility?.city || 'الرياض',
        district: activeFacility?.district || '',
        address: activeFacility?.address || '',
        phone: activeFacility?.phone || '',
        map_url: activeFacility?.map_url || '',
    });

    const [isSavingDetails, setIsSavingDetails] = useState(false);

    // Update state whenever activeFacility changes or updates from server
    React.useEffect(() => {
        if (activeFacility) {
            setFormData({
                name: activeFacility.name || '',
                branch_name: activeFacility.branch_name || '',
                type: activeFacility.type || 'clinic',
                moh_license_no: activeFacility.moh_license_no || '',
                city: activeFacility.city || 'الرياض',
                district: activeFacility.district || '',
                address: activeFacility.address || '',
                phone: activeFacility.phone || '',
                map_url: activeFacility.map_url || '',
            });
            setSelectedLogoFile(null);
            setPreviewUrl(null);
        }
    }, [
        activeFacility?.id,
        activeFacility?.name,
        activeFacility?.branch_name,
        activeFacility?.type,
        activeFacility?.moh_license_no,
        activeFacility?.city,
        activeFacility?.district,
        activeFacility?.address,
        activeFacility?.phone,
        activeFacility?.map_url,
        activeFacility?.logo_url,
    ]);

    const handleSwitchFacility = (facilityId: string | number) => {
        router.get(
            '/settings/profile',
            { facility_id: facilityId, tab: 'facility' },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleLogoFileChange = (file: File | undefined) => {
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            notify.error('خطأ في الملف', 'يرجى اختيار ملف صورة صالح (JPG, PNG, WebP, SVG).');
            return;
        }

        if (file.size > 4 * 1024 * 1024) {
            notify.error('حجم الملف كبير', 'الحد الأقصى لحجم الشعار هو 4 ميجابايت.');
            return;
        }

        setSelectedLogoFile(file);
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleLogoFileChange(e.dataTransfer.files[0]);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragActive(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragActive(false);
    };

    const handleSaveLogo = () => {
        if (!selectedLogoFile || !activeFacility) return;

        setIsUploadingLogo(true);
        const fd = new FormData();
        fd.append('facility_id', String(activeFacility.id));
        fd.append('logo', selectedLogoFile);

        router.post('/settings/facility/logo', fd, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsUploadingLogo(false);
                setSelectedLogoFile(null);
                setPreviewUrl(null);
                notify.success('تم التحديث', 'تم رفع وتحديث شعار المنشأة بنجاح.');
            },
            onError: (errs) => {
                setIsUploadingLogo(false);
                const msg = Object.values(errs)[0] || 'تعذر رفع شعار المنشأة.';
                notify.error('خطأ في الرفع', String(msg));
            },
        });
    };

    const handleCancelPreview = () => {
        setSelectedLogoFile(null);
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
    };

    const handleDeleteLogo = () => {
        if (!activeFacility || !activeFacility.logo_url) return;
        if (!window.confirm('هل أنت متأكد من إزالة شعار المنشأة واستعادة الأيقونة الافتراضية؟')) {
            return;
        }

        setIsDeletingLogo(true);
        router.delete('/settings/facility/logo', {
            data: { facility_id: activeFacility.id },
            preserveScroll: true,
            onSuccess: () => {
                setIsDeletingLogo(false);
                notify.success('تمت الإزالة', 'تمت إزالة الشعار واستعادة المظهر الافتراضي.');
            },
            onError: () => {
                setIsDeletingLogo(false);
                notify.error('خطأ', 'حدث خطأ أثناء إزالة الشعار.');
            },
        });
    };

    const handleSaveFacilityDetails = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeFacility) return;

        setIsSavingDetails(true);
        router.patch(
            '/settings/facility',
            {
                facility_id: activeFacility.id,
                ...formData,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSavingDetails(false);
                    notify.success('تم الحفظ', 'تم تحديث بيانات المنشأة الطبية بنجاح.');
                },
                onError: (errs) => {
                    setIsSavingDetails(false);
                    const msg = Object.values(errs)[0] || 'تعذر حفظ بيانات المنشأة.';
                    notify.error('خطأ في الحفظ', String(msg));
                },
            }
        );
    };

    if (!activeFacility) {
        return (
            <SurfaceCard variant="muted" padding="lg" rounded="3xl" className="text-center py-12">
                <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 font-['Cairo']">لا توجد منشأة طبية مرتبطة بحسابك</h3>
                <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
                    هذا القسم مخصص لمشرفي المنشآت والمستشفيات لإدارة الهوية البصرية وبيانات العيادات.
                </p>
            </SurfaceCard>
        );
    }

    const typeOptions = [
        { value: 'clinic', label: 'مجمع عيادات / مركز طبي' },
        { value: 'hospital', label: 'مستشفى متكامل' },
    ];

    const facilitySelectOptions = facilities.map((f) => ({
        value: f.id,
        label: `${f.name}${f.branch_name ? ` (${f.branch_name})` : ''}`,
        sublabel: `${f.type === 'hospital' ? 'مستشفى' : 'مجمع عيادات'} • ${f.city}`,
    }));

    return (
        <div className="space-y-6">
            {/* Multi-facility selector if user manages more than 1 facility */}
            {facilities.length > 1 && (
                <SurfaceCard variant="blue" padding="md" rounded="3xl" className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-2xl bg-white text-[#005ab5] border border-blue-200 flex items-center justify-center shrink-0 shadow-2xs">
                            <Building2 className="w-5 h-5" />
                        </span>
                        <div>
                            <span className="text-xs font-bold text-gray-900 block font-['Cairo']">
                                المنشأة الطبية النشطة حالياً
                            </span>
                            <span className="text-[11px] text-gray-500">
                                اختر المنشأة التي ترغب في تعديل شعارها وبياناتها الرسمية
                            </span>
                        </div>
                    </div>

                    <div className="w-full sm:w-72">
                        <CustomSelect
                            value={activeFacility.id}
                            onChange={(val) => handleSwitchFacility(val)}
                            options={facilitySelectOptions}
                            size="sm"
                        />
                    </div>
                </SurfaceCard>
            )}

            {/* 1. Facility Logo & Visual Brand Identity */}
            <SurfaceCard variant="default" padding="lg" rounded="3xl" className="space-y-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 shadow-2xs">
                            <Camera className="w-5 h-5" />
                        </span>
                        <div>
                            <h2 className="text-sm sm:text-base font-black text-gray-900 font-['Cairo']">
                                شعار المنشأة والهوية البصرية
                            </h2>
                            <p className="text-xs text-gray-500">
                                يظهر هذا الشعار في ترويسة المنشأة، شاشات الانتظار، بطاقات الحجز، والوصفات الطبية
                            </p>
                        </div>
                    </div>

                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {activeFacility.type === 'hospital' ? 'مستشفى' : 'عيادات طبية'}
                    </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    {/* Current Logo Preview */}
                    <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-50/80 rounded-3xl border border-dashed border-slate-200 text-center">
                        <div className="relative mb-3">
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="معاينة الشعار"
                                    className="w-28 h-28 rounded-3xl object-contain bg-white p-2 border-2 border-blue-400 shadow-md ring-4 ring-blue-100"
                                />
                            ) : activeFacility.logo_url ? (
                                <img
                                    src={activeFacility.logo_url}
                                    alt={activeFacility.name}
                                    className="w-28 h-28 rounded-3xl object-contain bg-white p-2 border border-slate-200 shadow-sm"
                                />
                            ) : (
                                <div className="w-28 h-28 rounded-3xl bg-linear-to-tr from-emerald-600 to-teal-500 text-white flex flex-col items-center justify-center shadow-md">
                                    <Hospital className="w-12 h-12 mb-1" />
                                    <span className="text-[10px] font-bold">بدون شعار</span>
                                </div>
                            )}

                            {previewUrl && (
                                <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-600 text-white shadow-xs">
                                    معاينة
                                </span>
                            )}
                        </div>

                        <span className="text-xs font-bold text-gray-900 font-['Cairo'] block">
                            {activeFacility.name}
                        </span>
                        <span className="text-[11px] text-gray-400 mt-0.5">
                            {activeFacility.branch_name ? `فرع ${activeFacility.branch_name}` : activeFacility.city}
                        </span>

                        {activeFacility.logo_url && !previewUrl && (
                            <button
                                type="button"
                                onClick={handleDeleteLogo}
                                disabled={isDeletingLogo || !canManage}
                                className="mt-3 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{isDeletingLogo ? 'جارٍ الحذف...' : 'إزالة الشعار الحالي'}</span>
                            </button>
                        )}
                    </div>

                    {/* Drag and Drop Zone */}
                    <div className="lg:col-span-8 flex flex-col justify-between h-full">
                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                'border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center min-h-[160px]',
                                dragActive
                                    ? 'border-[#005ab5] bg-blue-50/60 scale-[1.01]'
                                    : 'border-slate-300 hover:border-[#005ab5] hover:bg-blue-50/20 bg-white'
                            )}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                onChange={(e) => handleLogoFileChange(e.target.files?.[0])}
                                className="hidden"
                            />

                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#005ab5] flex items-center justify-center mb-2 shadow-2xs">
                                <Upload className="w-6 h-6" />
                            </div>

                            <p className="text-xs sm:text-sm font-bold text-slate-800 font-['Cairo'] mb-1">
                                اسحب وأفلت شعار المنشأة هنا، أو <span className="text-[#005ab5] underline">تصفح من جهازك</span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                                ندعم صيغ PNG, JPG, WebP, SVG حتى 4 ميجابايت (يفضل بأبعاد مربعة أو أفقية شفافة)
                            </p>
                        </div>

                        {previewUrl && (
                            <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={handleCancelPreview}
                                    disabled={isUploadingLogo}
                                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                                >
                                    إلغاء المعاينة
                                </button>

                                <LoadingButton
                                    type="button"
                                    onClick={handleSaveLogo}
                                    loading={isUploadingLogo}
                                    icon={<Check className="w-4 h-4" />}
                                    className="text-xs"
                                >
                                    حفظ واعتماد الشعار للمنشأة
                                </LoadingButton>
                            </div>
                        )}
                    </div>
                </div>
            </SurfaceCard>

            {/* 2. Facility Information and Settings Form */}
            <SurfaceCard variant="default" padding="lg" rounded="3xl" className="space-y-6">
                <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                    <span className="w-10 h-10 rounded-2xl bg-blue-50 text-[#005ab5] border border-blue-200 flex items-center justify-center shrink-0 shadow-2xs">
                        <Building2 className="w-5 h-5" />
                    </span>
                    <div>
                        <h2 className="text-sm sm:text-base font-black text-gray-900 font-['Cairo']">
                            بيانات وهوية المنشأة ومعلومات التواصل
                        </h2>
                        <p className="text-xs text-gray-500">
                            تحديث الاسم الرسمي، الفرع، الترخيص، العنوان وأرقام الهواتف المعروضة للمرضى
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSaveFacilityDetails} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormInput
                            label="اسم المنشأة الطبية الرسمي *"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="مثال: مستشفى د. سليمان الحبيب"
                            icon={<Hospital className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />

                        <FormInput
                            label="اسم الفرع / المركز"
                            value={formData.branch_name}
                            onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
                            placeholder="مثال: فرع العليا"
                            icon={<Building2 className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />

                        <div>
                            <label className="block text-xs font-bold text-gray-700 font-['Cairo'] mb-1.5">
                                نوع المنشأة الطبية *
                            </label>
                            <CustomSelect
                                value={formData.type}
                                onChange={(val) => setFormData({ ...formData, type: String(val) })}
                                options={typeOptions}
                                size="sm"
                            />
                        </div>

                        <FormInput
                            label="رقم ترخيص وزارة الصحة (MOH License)"
                            value={formData.moh_license_no}
                            onChange={(e) => setFormData({ ...formData, moh_license_no: e.target.value })}
                            placeholder="مثال: MOH-104829"
                            icon={<ShieldCheck className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />

                        <FormInput
                            label="المدينة *"
                            required
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            placeholder="الرياض، جدة، الدمام..."
                            icon={<MapPin className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />

                        <FormInput
                            label="الحي"
                            value={formData.district}
                            onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                            placeholder="مثال: حي العليا"
                            icon={<MapPin className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormInput
                            label="العنوان التفصيلي"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            placeholder="مثال: طريق الملك فهد، مقابل برج المملكة"
                            icon={<FileText className="w-4 h-4 text-gray-400" />}
                            disabled={!canManage}
                        />

                        <InternationalPhoneInput
                            label="هاتف المنشأة / الرقم الموحد"
                            value={formData.phone}
                            onChange={(fullPhone) => setFormData({ ...formData, phone: fullPhone })}
                            disabled={!canManage}
                        />
                    </div>

                    <FormInput
                        label="رابط الموقع على خرائط جوجل (Google Maps URL)"
                        value={formData.map_url}
                        onChange={(e) => setFormData({ ...formData, map_url: e.target.value })}
                        placeholder="https://maps.google.com/?q=..."
                        icon={<ExternalLink className="w-4 h-4 text-gray-400" />}
                        disabled={!canManage}
                    />

                    <div className="flex items-center justify-end pt-3 border-t border-gray-100">
                        <LoadingButton
                            type="submit"
                            loading={isSavingDetails}
                            disabled={!canManage}
                            icon={<Check className="w-4 h-4" />}
                            className="px-6 py-2.5 text-xs font-bold"
                        >
                            حفظ وتحديث بيانات المنشأة
                        </LoadingButton>
                    </div>
                </form>
            </SurfaceCard>
        </div>
    );
};
