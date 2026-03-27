import { supabase } from '@/supabase/client';
import type { Transaction } from '@/types/domain';
import type { RecordPaymentInput, ReversalInput } from '@/types/api';

export const transactionRepo = {
    /**
     * Fetches all transactions for a loan.
     */
    async getByLoanId(loanId: string): Promise<Transaction[]> {
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('loan_id', loanId)
            .order('txn_date', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    /**
     * Creates a new payment transaction.
     * Uses client_id for idempotency.
     */
    async create(input: RecordPaymentInput): Promise<Transaction> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('Not authenticated');

        const { data, error } = await supabase
            .from('transactions')
            .insert({
                loan_id: input.loan_id,
                created_by: user.user.id,
                txn_date: input.txn_date,
                txn_type: 'repayment',
                amount: input.amount,
                split_principal: input.split_principal,
                split_interest: input.split_interest,
                payment_method: input.payment_method || null,
                reference: input.reference || null,
                notes: input.notes || null,
                client_id: input.client_id,
            })
            .select()
            .single();

        if (error) {
            // Handle idempotency - if duplicate client_id, fetch existing
            if (error.code === '23505') { // unique_violation
                const { data: existing } = await supabase
                    .from('transactions')
                    .select()
                    .eq('loan_id', input.loan_id)
                    .eq('client_id', input.client_id)
                    .single();

                if (existing) return existing;
            }
            throw error;
        }

        if (!data) throw new Error('Failed to create transaction');
        return data;
    },

    /**
     * Creates a reversal transaction.
     */
    async createReversal(input: ReversalInput): Promise<Transaction> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('Not authenticated');

        // Fetch original transaction
        const { data: original, error: fetchError } = await supabase
            .from('transactions')
            .select('*')
            .eq('id', input.reversed_txn_id)
            .single();

        if (fetchError) throw fetchError;
        if (!original) throw new Error('Original transaction not found');

        // Create reversal
        const { data, error } = await supabase
            .from('transactions')
            .insert({
                loan_id: input.loan_id,
                created_by: user.user.id,
                txn_date: input.txn_date,
                txn_type: 'reversal',
                amount: original.amount,
                split_principal: original.split_principal,
                split_interest: original.split_interest,
                reversed_txn_id: input.reversed_txn_id,
                notes: input.notes || `Reversal of transaction ${input.reversed_txn_id}`,
                client_id: input.client_id,
            })
            .select()
            .single();

        if (error) throw error;
        if (!data) throw new Error('Failed to create reversal');
        return data;
    },

    /**
     * Updates a transaction (only within edit window).
     */
    async update(id: string, updates: Partial<Transaction>): Promise<Transaction> {
        console.log('transactionRepo.update called with:', { id, updates });

        const { data, error } = await supabase
            .from('transactions')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        console.log('transactionRepo.update result:', { data, error });

        if (error) {
            console.error('transactionRepo.update error:', error);
            throw error;
        }
        if (!data) throw new Error('Failed to update transaction');
        return data;
    },

    /**
     * Deletes a transaction.
     */
    async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id);

        if (error) throw error;
    },

    /**
     * Checks if a transaction is still editable (within edit window).
     */
    async isEditable(id: string): Promise<boolean> {
        const { data, error } = await supabase
            .from('transactions')
            .select('created_at, edit_window_minutes, locked_at')
            .eq('id', id)
            .single();

        if (error || !data) return false;
        if (data.locked_at) return false;

        const createdAt = new Date(data.created_at);
        const windowMs = data.edit_window_minutes * 60 * 1000;
        const now = new Date();

        return (now.getTime() - createdAt.getTime()) <= windowMs;
    },
};
