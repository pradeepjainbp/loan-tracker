/**
 * API request and response types
 */

import type {
    InterestType,
    InterestPeriod,
    CompoundingFrequency,
    Permission,
    Relationship,
    PaymentMethod,
} from './domain';

// ============================================================
// LOAN API
// ============================================================

export interface CreateLoanInput {
    currency: string;
    principal_initial: number;
    start_date: string;
    due_date?: string | null;
    interest_type: InterestType;
    interest_rate?: number | null;
    interest_rate_period?: InterestPeriod | null;
    compounding_frequency?: CompoundingFrequency | null;
    tags?: string[];
    notes?: string | null;
    display_name?: string | null; // Counterparty display name
    timezone?: string;
    // Creator's relationship to this loan
    creator_relationship: 'lender' | 'borrower' | 'observer';
    // Counterparty info (for lender/borrower mode)
    counterparty_name?: string;
    counterparty_email?: string | null;
    // Observer mode: separate lender and borrower
    lender_name?: string;
    lender_email?: string | null;
    borrower_name?: string;
    borrower_email?: string | null;
}

export interface UpdateLoanInput {
    principal_initial?: number;
    currency?: string;
    start_date?: string;
    due_date?: string | null;
    interest_type?: 'none' | 'simple' | 'compound';
    interest_rate?: number | null;
    interest_rate_period?: 'day' | 'month' | 'year' | null;
    compounding_frequency?: 'daily' | 'monthly' | 'quarterly' | 'yearly' | null;
    tags?: string[];
    notes?: string | null;
    status?: 'active' | 'settled' | 'closed';
}

// ============================================================
// TRANSACTION API
// ============================================================

export interface RecordPaymentInput {
    loan_id: string;
    txn_date: string;
    amount: number;
    split_principal: number;
    split_interest: number;
    payment_method?: PaymentMethod | null;
    reference?: string | null;
    notes?: string | null;
    client_id: string;
}

export interface ReversalInput {
    loan_id: string;
    reversed_txn_id: string;
    txn_date: string;
    notes?: string | null;
    client_id: string;
}

// ============================================================
// INVITATION API
// ============================================================

export interface InviteUserInput {
    loan_id: string;
    invite_email: string;
    permission: Permission;
    relationship: Relationship;
}

export interface UpdatePartyInput {
    permission?: Permission;
    status?: 'active' | 'revoked';
}

// ============================================================
// PROFILE API
// ============================================================

export interface UpdateProfileInput {
    display_name?: string;
    avatar_url?: string | null;
    default_currency?: string;
    date_format?: string;
}

// ============================================================
// ERROR TYPES
// ============================================================

export interface AppError {
    kind: 'network' | 'auth' | 'validation' | 'permission' | 'unknown';
    message: string;
    retryable: boolean;
    originalError?: Error;
}
