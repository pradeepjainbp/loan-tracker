import { supabase } from '@/supabase/client';
import type { Loan } from '@/types/domain';
import type { CreateLoanInput, UpdateLoanInput } from '@/types/api';

export const loanRepo = {
    /**
     * Fetches all loans the current user has access to.
     * RLS ensures only accessible loans are returned.
     */
    async getAll(): Promise<Loan[]> {
        const { data, error } = await supabase
            .from('loans')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    /**
     * Fetches a single loan by ID.
     * @throws Error if loan not found or user lacks access
     */
    async getById(id: string): Promise<Loan> {
        const { data, error } = await supabase
            .from('loans')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        if (!data) throw new Error('Loan not found');
        return data;
    },

    /**
     * Creates a new loan with the current user as creator.
     * Also creates loan_parties entries for creator and counterparty.
     */
    async create(input: CreateLoanInput): Promise<Loan> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('Not authenticated');

        // Create the loan
        const loanData = {
            created_by: user.user.id,
            currency: input.currency,
            principal_initial: input.principal_initial,
            start_date: input.start_date,
            due_date: input.due_date || null,
            interest_type: input.interest_type,
            interest_rate: input.interest_rate || null,
            interest_rate_period: input.interest_rate_period || null,
            compounding_frequency: input.compounding_frequency || null,
            tags: input.tags || [],
            notes: input.notes || null,
            display_name: input.display_name || null,
            timezone: input.timezone || 'UTC',
        };

        const { data: loan, error: loanError } = await supabase
            .from('loans')
            .insert(loanData)
            .select()
            .single();

        if (loanError) throw loanError;
        if (!loan) throw new Error('Failed to create loan');

        if (input.creator_relationship === 'observer') {
            // Observer mode: Create parties for lender, borrower, and observer

            // 1. Observer (creator) as admin
            const { error: observerError } = await supabase
                .from('loan_parties')
                .insert({
                    loan_id: loan.id,
                    user_id: user.user.id,
                    permission: 'admin',
                    relationship: 'observer',
                    status: 'active',
                    invited_by: user.user.id,
                });

            if (observerError) throw observerError;

            // 2. Lender (pending invite if email provided)
            if (input.lender_email) {
                const { error: lenderError } = await supabase
                    .from('loan_parties')
                    .insert({
                        loan_id: loan.id,
                        invite_email: input.lender_email.toLowerCase(),
                        permission: 'editor',
                        relationship: 'lender',
                        status: 'pending',
                        invited_by: user.user.id,
                    });

                if (lenderError) throw lenderError;
            }

            // 3. Borrower (pending invite if email provided)
            if (input.borrower_email) {
                const { error: borrowerError } = await supabase
                    .from('loan_parties')
                    .insert({
                        loan_id: loan.id,
                        invite_email: input.borrower_email.toLowerCase(),
                        permission: 'editor',
                        relationship: 'borrower',
                        status: 'pending',
                        invited_by: user.user.id,
                    });

                if (borrowerError) throw borrowerError;
            }
        } else {
            // Regular mode: Create loan party for creator (admin)
            const creatorRelationship = input.creator_relationship === 'lender'
                ? 'lender'
                : 'borrower';

            const { error: creatorPartyError } = await supabase
                .from('loan_parties')
                .insert({
                    loan_id: loan.id,
                    user_id: user.user.id,
                    permission: 'admin',
                    relationship: creatorRelationship,
                    status: 'active',
                    invited_by: user.user.id,
                });

            if (creatorPartyError) throw creatorPartyError;

            // Create loan party for counterparty (pending invite)
            const counterpartyRelationship = creatorRelationship === 'lender'
                ? 'borrower'
                : 'lender';

            if (input.counterparty_email) {
                const { error: counterpartyError } = await supabase
                    .from('loan_parties')
                    .insert({
                        loan_id: loan.id,
                        invite_email: input.counterparty_email.toLowerCase(),
                        permission: 'editor',
                        relationship: counterpartyRelationship,
                        status: 'pending',
                        invited_by: user.user.id,
                    });

                if (counterpartyError) throw counterpartyError;
            }
        }

        return loan;
    },

    /**
     * Updates a loan's non-financial fields.
     */
    async update(id: string, input: UpdateLoanInput): Promise<void> {
        const { error } = await supabase
            .from('loans')
            .update({
                ...input,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id);

        if (error) throw error;
    },

    /**
     * Deletes a loan. Only admins can delete.
     */
    async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', id);

        if (error) throw error;
    },
};
