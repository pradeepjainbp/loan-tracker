/**
 * Core domain types for LoanTracker 2.0
 * These types mirror the database schema from SCHEMA.md
 */

// ============================================================
// ENUMS (as const for type safety)
// ============================================================

export const INTEREST_TYPES = ['none', 'simple', 'compound'] as const;
export type InterestType = typeof INTEREST_TYPES[number];

export const INTEREST_PERIODS = ['day', 'month', 'year'] as const;
export type InterestPeriod = typeof INTEREST_PERIODS[number];

export const COMPOUNDING_FREQUENCIES = ['daily', 'monthly', 'quarterly', 'yearly'] as const;
export type CompoundingFrequency = typeof COMPOUNDING_FREQUENCIES[number];

export const LOAN_STATUSES = ['active', 'settled', 'closed'] as const;
export type LoanStatus = typeof LOAN_STATUSES[number];

export const PERMISSIONS = ['viewer', 'editor', 'admin'] as const;
export type Permission = typeof PERMISSIONS[number];

export const RELATIONSHIPS = ['lender', 'borrower', 'observer'] as const;
export type Relationship = typeof RELATIONSHIPS[number];

export const PARTY_STATUSES = ['pending', 'active', 'revoked'] as const;
export type PartyStatus = typeof PARTY_STATUSES[number];

export const TXN_TYPES = [
    'repayment',
    'principal_increase',
    'principal_decrease',
    'interest_adjustment',
    'reversal'
] as const;
export type TransactionType = typeof TXN_TYPES[number];

export const PAYMENT_METHODS = ['cash', 'bank', 'upi', 'cheque', 'other'] as const;
export type PaymentMethod = typeof PAYMENT_METHODS[number];

export const REMINDER_TONES = ['gentle', 'neutral', 'firm'] as const;
export type ReminderTone = typeof REMINDER_TONES[number];

export const REMINDER_STATUSES = ['scheduled', 'cancelled'] as const;
export type ReminderStatus = typeof REMINDER_STATUSES[number];

// ============================================================
// CORE ENTITIES
// ============================================================

export interface Profile {
    id: string;
    display_name: string;
    email: string;
    avatar_url: string | null;
    default_currency: string;
    date_format: string;
    created_at: string;
    updated_at: string;
}

export interface Loan {
    id: string;
    dev_id?: string; // Human-readable developer ID (LYYMMDD-XXXXXX)
    created_by: string;
    currency: string;
    principal_initial: number;
    start_date: string; // ISO date string YYYY-MM-DD
    due_date: string | null;
    interest_type: InterestType;
    interest_rate: number | null;
    interest_rate_period: InterestPeriod | null;
    compounding_frequency: CompoundingFrequency | null;
    tags: string[];
    notes: string | null;
    display_name?: string | null; // Cached counterparty name
    status: LoanStatus;
    timezone: string;
    created_at: string;
    updated_at: string;
}

export interface LoanParty {
    id: string;
    loan_id: string;
    user_id: string | null;
    invite_email: string | null;
    permission: Permission;
    relationship: Relationship;
    status: PartyStatus;
    invited_by: string;
    created_at: string;
    updated_at: string;
}

export interface Transaction {
    id: string;
    loan_id: string;
    created_by: string;
    txn_date: string; // ISO date string YYYY-MM-DD
    txn_type: TransactionType;
    amount: number;
    split_principal: number;
    split_interest: number;
    payment_method: PaymentMethod | null;
    reference: string | null;
    notes: string | null;
    reversed_txn_id: string | null;
    client_id: string;
    edit_window_minutes: number;
    locked_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Attachment {
    id: string;
    loan_id: string;
    uploaded_by: string;
    storage_path: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
}

export interface Reminder {
    id: string;
    loan_id: string;
    created_by: string;
    remind_at: string;
    tone: ReminderTone;
    status: ReminderStatus;
    created_at: string;
}

export interface AuditLogEntry {
    id: string;
    table_name: string;
    record_id: string;
    action: 'insert' | 'update' | 'delete';
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    changed_by: string;
    changed_at: string;
}

// ============================================================
// DERIVED / COMPUTED TYPES (not stored in DB)
// ============================================================

export interface LoanSummary {
    loan_id: string;
    outstanding_principal: number;
    total_interest_accrued: number;
    total_repaid: number;
    last_payment_date: string | null;
    last_updated_by: string;
    last_updated_at: string;
}

export interface DashboardAggregates {
    total_lent_outstanding: number;
    total_borrowed_outstanding: number;
    count_lent: number;
    count_borrowed: number;
    count_observer: number;
    needs_attention: NeedsAttentionItem[];
}

export interface NeedsAttentionItem {
    loan_id: string;
    person_name: string;
    issue_type: 'due_soon' | 'overdue' | 'recently_settled';
    due_date?: string;
    days_remaining?: number;
    days_overdue?: number;
}

// ============================================================
// UI ROLE HELPER
// ============================================================

export type UserRole = 'lent' | 'borrowed' | 'observer';

export function relationshipToRole(relationship: Relationship): UserRole {
    switch (relationship) {
        case 'lender': return 'lent';
        case 'borrower': return 'borrowed';
        case 'observer': return 'observer';
    }
}
