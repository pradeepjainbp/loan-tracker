/**
 * Zustand store state types
 */

import type { Session, User } from '@supabase/supabase-js';
import type { Profile, Loan, Transaction, LoanParty, DashboardAggregates } from './domain';
import type { CreateLoanInput, UpdateLoanInput, RecordPaymentInput, UpdateProfileInput } from './api';

// ============================================================
// AUTH STORE
// ============================================================

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
    session: Session | null;
    profile: Profile | null;
    authStatus: AuthStatus;
    user: User | null; // Convenience getter for session.user

    signInWithGoogle: () => Promise<void>;
    signInWithEmail: (email: string) => Promise<void>;
    signOut: () => Promise<void>;
    refreshSession: () => Promise<void>;
    setSession: (session: Session | null) => void;
    setProfile: (profile: Profile | null) => void;
    updateProfile: (data: UpdateProfileInput) => Promise<void>;
}

// ============================================================
// LOANS STORE
// ============================================================

export type RoleFilter = 'lent' | 'borrowed' | 'observer' | 'all';
export type StatusFilter = 'active' | 'overdue' | 'settled' | 'all';

export interface LoansFilters {
    role: RoleFilter;
    status: StatusFilter;
    searchQuery: string;
}

export interface LoansState {
    loans: Map<string, Loan>;
    parties: Map<string, LoanParty[]>; // keyed by loan_id
    loading: boolean;
    error: string | null;
    lastSyncedAt: Date | null;
    filters: LoansFilters;

    fetchLoans: () => Promise<void>;
    fetchLoanById: (id: string) => Promise<void>;
    createLoan: (data: CreateLoanInput) => Promise<Loan>;
    updateLoan: (id: string, data: UpdateLoanInput) => Promise<void>;
    closeLoan: (id: string) => Promise<void>;
    deleteLoan: (id: string) => Promise<void>;
    setFilters: (filters: Partial<LoansFilters>) => void;
    clearFilters: () => void;
}

// ============================================================
// LEDGER STORE
// ============================================================

export interface PendingWrite {
    clientId: string;
    data: RecordPaymentInput;
    status: 'pending' | 'syncing' | 'failed';
    retryCount: number;
    error?: string;
    createdAt: Date;
}

export interface LedgerState {
    transactionsByLoan: Map<string, Transaction[]>;
    pendingWrites: Map<string, PendingWrite>;
    loading: boolean;
    error: string | null;

    fetchTransactions: (loanId: string) => Promise<void>;
    recordPayment: (data: RecordPaymentInput) => Promise<Transaction>;
    revertTransaction: (loanId: string, txnId: string) => Promise<void>;
    updateTransaction: (transactionId: string, data: Partial<{ amount: number; txn_date: string; notes?: string }>) => Promise<Transaction | undefined>;
    deleteTransaction: (transactionId: string) => Promise<void>;
    retryPendingWrites: () => Promise<void>;
    clearPendingWrite: (clientId: string) => void;
}

// ============================================================
// UI STORE
// ============================================================

export type ThemeMode = 'light' | 'dark' | 'system';
export type SnackbarType = 'info' | 'success' | 'error' | 'warning';

export interface Snackbar {
    id: string;
    message: string;
    type: SnackbarType;
    duration?: number;
}

export interface UIState {
    theme: ThemeMode;
    snackbars: Snackbar[];
    loadingKeys: Set<string>;

    showSnackbar: (message: string, type?: SnackbarType, duration?: number) => void;
    dismissSnackbar: (id: string) => void;
    setLoading: (key: string, loading: boolean) => void;
    isLoading: (key: string) => boolean;
    setTheme: (theme: ThemeMode) => void;
}

// ============================================================
// DASHBOARD STORE
// ============================================================

export interface DashboardState {
    aggregates: DashboardAggregates | null;
    loading: boolean;
    error: string | null;
    lastFetchedAt: Date | null;

    fetchDashboard: () => Promise<void>;
    refresh: () => Promise<void>;
}
