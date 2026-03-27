import { create } from 'zustand';
import { supabase } from '@/supabase/client';
import type { DashboardAggregates } from '@/types/domain';
import type { DashboardState } from '@/types/store';

export const useDashboardStore = create<DashboardState>((set, get) => ({
    aggregates: null,
    loading: false,
    error: null,
    lastFetchedAt: null,

    fetchDashboard: async () => {
        set({ loading: true, error: null });

        try {
            // Get current user
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            // Fetch loans with loan_parties for the current user
            const { data: loans, error: loansError } = await supabase
                .from('loans')
                .select('*');

            if (loansError) throw loansError;

            // Fetch user's party relationships
            const { data: parties, error: partiesError } = await supabase
                .from('loan_parties')
                .select('*')
                .eq('user_id', user.id)
                .eq('status', 'active');

            if (partiesError) throw partiesError;

            // Create a map of loan_id to relationship
            const relationshipMap = new Map<string, string>();
            parties?.forEach(p => {
                relationshipMap.set(p.loan_id, p.relationship);
            });

            // Calculate aggregates based on user's relationship
            const activeLoans = loans?.filter(l => l.status === 'active') || [];

            let totalLent = 0;
            let totalBorrowed = 0;
            let countLent = 0;
            let countBorrowed = 0;
            let countObserver = 0;

            activeLoans.forEach(loan => {
                const relationship = relationshipMap.get(loan.id);
                const amount = Number(loan.principal_initial) || 0;

                if (relationship === 'lender') {
                    totalLent += amount;
                    countLent++;
                } else if (relationship === 'borrower') {
                    totalBorrowed += amount;
                    countBorrowed++;
                } else if (relationship === 'observer') {
                    countObserver++;
                }
            });

            const aggregates: DashboardAggregates = {
                total_lent_outstanding: totalLent,
                total_borrowed_outstanding: totalBorrowed,
                count_lent: countLent,
                count_borrowed: countBorrowed,
                count_observer: countObserver,
                needs_attention: [],
            };

            set({
                aggregates,
                loading: false,
                lastFetchedAt: new Date(),
            });
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to fetch dashboard',
            });
        }
    },

    refresh: async () => {
        await get().fetchDashboard();
    },
}));

