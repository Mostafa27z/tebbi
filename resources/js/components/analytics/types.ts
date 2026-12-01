export type OverviewRange = 'all' | '30d' | '14d' | '7d';

export interface DailyTrendPoint {
    date: string;
    label: string;
    day_name: string;
    total: number;
    completed: number;
    no_show: number;
    active: number;
}

export interface StatusSlice {
    key: string;
    label: string;
    count: number;
    percentage: number;
    color: string;
}

export interface DoctorPerformanceRow {
    id: number;
    name: string;
    avatar?: string | null;
    specialty: string;
    is_available_today: boolean;
    total_appointments: number;
    completed_count: number;
    no_show_count: number;
    active_now: number;
    share_percentage: number;
}

export interface SpecialtyBreakdownRow {
    id: number;
    name: string;
    doctors_count: number;
    appointments_count: number;
    share_percentage: number;
}

export interface ServiceBreakdownRow {
    name: string;
    count: number;
    completed_count: number;
    revenue: number;
    share_percentage: number;
}

export interface WeekdayBreakdownRow {
    day_of_week: number;
    name: string;
    count: number;
    share_percentage: number;
    bar_percentage: number;
}

export interface FacilityOverviewPayload {
    range: OverviewRange;
    role_view: 'admin' | 'reception';
    summary: {
        total_appointments: number;
        completed_count: number;
        no_show_count: number;
        cancelled_count: number;
        active_upcoming_count: number;
        waiting_now_count: number;
        in_consultation_now_count: number;
        today_total: number;
        completion_rate: number;
        no_show_rate: number;
        total_doctors: number;
        available_doctors_now: number;
        total_specialties: number;
        total_receptionists: number;
        completed_revenue: number | null;
        paid_revenue: number | null;
    };
    daily_trend: DailyTrendPoint[];
    status_breakdown: StatusSlice[];
    doctors_performance: DoctorPerformanceRow[];
    specialties_breakdown: SpecialtyBreakdownRow[];
    generated_at: string;
}

export interface DoctorOverviewPayload {
    range: OverviewRange;
    role_view: 'doctor';
    summary: {
        total_appointments: number;
        completed_count: number;
        no_show_count: number;
        cancelled_count: number;
        active_upcoming_count: number;
        waiting_now_count: number;
        in_consultation_now_count: number;
        today_total: number;
        prescriptions_count: number;
        completion_rate: number;
        no_show_rate: number;
        completed_revenue: number;
        active_services_count: number;
    };
    daily_trend: DailyTrendPoint[];
    status_breakdown: StatusSlice[];
    services_breakdown: ServiceBreakdownRow[];
    weekday_breakdown: WeekdayBreakdownRow[];
    generated_at: string;
}

export interface FacilityPerformanceRow {
    id: number;
    name: string;
    branch_name?: string | null;
    group_name?: string | null;
    city?: string | null;
    type: string;
    logo_url?: string | null;
    is_active: boolean;
    is_verified: boolean;
    has_api: boolean;
    doctors_count: number;
    total_appointments: number;
    completed_count: number;
    no_show_count: number;
    active_now: number;
    completion_rate: number;
    revenue: number;
}

export interface ApiPlatformSummary {
    total_credentials: number;
    active_credentials: number;
    live_credentials: number;
    sandbox_credentials: number;
    revoked_credentials: number;
    facilities_with_api_count: number;
    total_facilities_count: number;
    api_adoption_rate: number;
    total_api_requests: number;
    api_success_rate: number;
    avg_latency_ms: number;
    api_booked_appointments_count: number;
}

export interface ApiIntegrationSummaryRow {
    id: number;
    integration_name: string;
    owner_name: string;
    environment: 'live' | 'sandbox' | string;
    status: string;
    requests_count: number;
    last_used_at?: string | null;
}

export interface GroupBreakdownRow {
    id: number;
    name: string;
    facilities_count: number;
    doctors_count: number;
    appointments_count: number;
    completed_count: number;
    share_percentage: number;
}

export interface SuperAdminOverviewPayload {
    range: OverviewRange;
    role_view: 'super_admin';
    summary: {
        total_appointments: number;
        completed_count: number;
        no_show_count: number;
        cancelled_count: number;
        active_upcoming_count: number;
        waiting_now_count: number;
        in_consultation_now_count: number;
        today_total: number;
        completion_rate: number;
        no_show_rate: number;
        completed_revenue: number;
        paid_revenue: number;
        prescriptions_count: number;
        total_patients: number;
        total_groups: number;
        total_facilities: number;
        active_facilities: number;
        verified_facilities: number;
        hospitals_count: number;
        clinics_count: number;
        total_doctors: number;
        approved_doctors: number;
        pending_doctors: number;
        available_doctors_now: number;
        total_specialties: number;
        total_staff: number;
        total_receptionists: number;
        total_managers: number;
        compliance_rate: string;
        avg_waiting_time: string;
    };
    api_summary: ApiPlatformSummary;
    api_integrations: ApiIntegrationSummaryRow[];
    daily_trend: DailyTrendPoint[];
    status_breakdown: StatusSlice[];
    facilities_breakdown: FacilityPerformanceRow[];
    specialties_breakdown: SpecialtyBreakdownRow[];
    groups_breakdown: GroupBreakdownRow[];
    generated_at: string;
}
