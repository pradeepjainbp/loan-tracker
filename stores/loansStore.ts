import { create } from 'zustand';
import { supabase } from '@/supabase/client';
import { loanRepo } from '@/repositories/loanRepo';
import { loanPartyRepo } from '@/repositories/loanPartyRepo';
import type { Loan } from '@/types/domain';
import type { LoansState, LoansFilters } from '@/types/store';
import type { CreateLoanInput, UpdateLoanInput } from '@/types/api';

const DEFAULT_FILTERS: LoansFilters = {
    role: 'all',
    status: 'all',
    searchQuery: '',
};

export const useLoansStore = create<LoansState>((set, get) => ({
    loans: new Map(),
    parties: new Map(),
    loading: false,
    error: null,
    lastSyncedAt: null,
    filters: { ...DEFAULT_FILTERS },

    fetchLoans: async () => {
        set({ loading: true, error: null });

        try {
            const loans = await loanRepo.getAll();
            const loansMap = new Map<string, Loan>();

            for (const loan of loans) {
                loansMap.set(loan.id, loan);

                // Fetch parties for each loan
                const parties = await loanPartyRepo.getByLoanId(loan.id);
                set((state) => ({
                    parties: new Map(state.parties).set(loan.id, parties),
                }));
            }

            set({
                loans: loansMap,
                loading: false,
                lastSyncedAt: new Date(),
            });
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to fetch loans',
            });
        }
    },

    fetchLoanById: async (id: string) => {
        set({ loading: true, error: null });

        try {
            const loan = await loanRepo.getById(id);
            const parties = await loanPartyRepo.getByLoanId(id);

            set((state) => ({
                loans: new Map(state.loans).set(id, loan),
                parties: new Map(state.parties).set(id, parties),
                loading: false,
            }));
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to fetch loan',
            });
        }
    },

    createLoan: async (input: CreateLoanInput) => {
        set({ loading: true, error: null });

        try {
            const loan = await loanRepo.create(input);

            set((state) => ({
                loans: new Map(state.loans).set(loan.id, loan),
                loading: false,
            }));

            // Refresh to get parties
            await get().fetchLoanById(loan.id);

            return loan;
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to create loan',
            });
            throw error;
        }
    },

    updateLoan: async (id: string, data: UpdateLoanInput) => {
        const prevLoan = get().loans.get(id);
        if (!prevLoan) throw new Error('Loan not found');

        // Optimistic update for non-financial changes
        set((state) => ({
            loans: new Map(state.loans).set(id, { ...prevLoan, ...data } as Loan),
        }));

        try {
            await loanRepo.update(id, data);
        } catch (error) {
            // Rollback
            set((state) => ({
                loans: new Map(state.loans).set(id, prevLoan),
                error: error instanceof Error ? error.message : 'Failed to update loan',
            }));
            throw error;
        }
    },

    closeLoan: async (id: string) => {
        await get().updateLoan(id, { status: 'closed' });
    },

    deleteLoan: async (id: string) => {
        // Note: We delete the loan first, which should cascade delete related records
        // This avoids the "Cannot remove last admin" constraint on loan_parties

        // 1. Delete all transactions for this loan first
        const { error: txnError } = await supabase
            .from('transactions')
            .delete()
            .eq('loan_id', id);

        if (txnError) {
            console.error('Error deleting transactions:', txnError);
            throw new Error('Failed to delete loan transactions');
        }

        // 2. Delete the loan itself (this should cascade delete loan_parties if set up)
        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting loan:', error);
            throw error;
        }

        // Note: If loan deletion succeeds, parties are either cascade-deleted
        // or we'll clean them up manually
        const { error: partiesError } = await supabase
            .from('loan_parties')
            .delete()
            .eq('loan_id', id);

        // Don't throw if parties deletion fails - they might already be cascade-deleted
        if (partiesError) {
            console.warn('Note: loan_parties cleanup returned:', partiesError.message);
        }

        // Remove from local state
        set((state) => {
            const newLoans = new Map(state.loans);
            newLoans.delete(id);
            const newParties = new Map(state.parties);
            newParties.delete(id);
            return { loans: newLoans, parties: newParties };
        });
    },

    setFilters: (filters: Partial<LoansFilters>) => {
        set((state) => ({
            filters: { ...state.filters, ...filters },
        }));
    },

    clearFilters: () => {
        set({ filters: { ...DEFAULT_FILTERS } });
    },
}));

// Selectors
export const useFilteredLoans = () => {
    const { loans, parties, filters } = useLoansStore();

    return Array.from(loans.values()).filter((loan) => {
        // Status filter
        if (filters.status !== 'all' && loan.status !== filters.status) {
            return false;
        }

        // Role filter
        if (filters.role !== 'all') {
            const loanParties = parties.get(loan.id) || [];
            const userParty = loanParties.find((p) => p.status === 'active');

            if (!userParty) return false;

            const roleMatch =
                (filters.role === 'lent' && userParty.relationship === 'lender') ||
                (filters.role === 'borrowed' && userParty.relationship === 'borrower') ||
                (filters.role === 'observer' && userParty.relationship === 'observer');

            if (!roleMatch) return false;
        }

        // Search filter
        if (filters.searchQuery) {
            const query = filters.searchQuery.toLowerCase();
            const matchesNotes = loan.notes?.toLowerCase().includes(query);
            const matchesTags = loan.tags?.some((t) => t.toLowerCase().includes(query));

            if (!matchesNotes && !matchesTags) {
                return false;
            }
        }

        return true;
    });
};
