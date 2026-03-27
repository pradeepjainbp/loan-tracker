import { create } from 'zustand';
import { transactionRepo } from '@/repositories/transactionRepo';
import { generateClientId } from '@/utils/helpers/idempotency';
import type { LedgerState, PendingWrite } from '@/types/store';
import type { RecordPaymentInput } from '@/types/api';

export const useLedgerStore = create<LedgerState>((set, get) => ({
    transactionsByLoan: new Map(),
    pendingWrites: new Map(),
    loading: false,
    error: null,

    fetchTransactions: async (loanId: string) => {
        set({ loading: true, error: null });

        try {
            const transactions = await transactionRepo.getByLoanId(loanId);

            set((state) => ({
                transactionsByLoan: new Map(state.transactionsByLoan).set(loanId, transactions),
                loading: false,
            }));
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to fetch transactions',
            });
        }
    },

    recordPayment: async (data: RecordPaymentInput) => {
        const clientId = data.client_id || generateClientId();
        const paymentData = { ...data, client_id: clientId };

        // Add to pending writes
        const pendingWrite: PendingWrite = {
            clientId,
            data: paymentData,
            status: 'syncing',
            retryCount: 0,
            createdAt: new Date(),
        };

        set((state) => ({
            pendingWrites: new Map(state.pendingWrites).set(clientId, pendingWrite),
        }));

        try {
            // PESSIMISTIC: Wait for server confirmation
            const transaction = await transactionRepo.create(paymentData);

            // Remove from pending, add to transactions
            set((state) => {
                const newPending = new Map(state.pendingWrites);
                newPending.delete(clientId);

                const loanTxns = state.transactionsByLoan.get(data.loan_id) || [];
                const newTxns = new Map(state.transactionsByLoan).set(
                    data.loan_id,
                    [...loanTxns, transaction]
                );

                return {
                    pendingWrites: newPending,
                    transactionsByLoan: newTxns,
                };
            });

            return transaction;
        } catch (error) {
            // Mark as failed
            set((state) => {
                const pending = state.pendingWrites.get(clientId);
                if (pending) {
                    const updated: PendingWrite = {
                        ...pending,
                        status: 'failed',
                        error: error instanceof Error ? error.message : 'Failed to record payment',
                    };
                    return {
                        pendingWrites: new Map(state.pendingWrites).set(clientId, updated),
                    };
                }
                return state;
            });

            throw error;
        }
    },

    revertTransaction: async (loanId: string, txnId: string) => {
        set({ loading: true, error: null });

        try {
            const reversal = await transactionRepo.createReversal({
                loan_id: loanId,
                reversed_txn_id: txnId,
                txn_date: new Date().toISOString().split('T')[0],
                client_id: generateClientId(),
            });

            set((state) => {
                const loanTxns = state.transactionsByLoan.get(loanId) || [];
                return {
                    transactionsByLoan: new Map(state.transactionsByLoan).set(
                        loanId,
                        [...loanTxns, reversal]
                    ),
                    loading: false,
                };
            });
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to revert transaction',
            });
            throw error;
        }
    },

    retryPendingWrites: async () => {
        const { pendingWrites } = get();

        for (const [clientId, pending] of pendingWrites) {
            if (pending.status === 'failed' && pending.retryCount < 3) {
                // Update retry count
                set((state) => ({
                    pendingWrites: new Map(state.pendingWrites).set(clientId, {
                        ...pending,
                        status: 'syncing',
                        retryCount: pending.retryCount + 1,
                    }),
                }));

                try {
                    await get().recordPayment(pending.data);
                } catch {
                    // Will be marked failed by recordPayment
                }
            }
        }
    },

    clearPendingWrite: (clientId: string) => {
        set((state) => {
            const newPending = new Map(state.pendingWrites);
            newPending.delete(clientId);
            return { pendingWrites: newPending };
        });
    },

    updateTransaction: async (transactionId: string, data: Partial<{ amount: number; txn_date: string; notes?: string }>) => {
        set({ loading: true, error: null });

        try {
            const updated = await transactionRepo.update(transactionId, data);

            // Update in local state
            set((state) => {
                const newTransactionsByLoan = new Map(state.transactionsByLoan);
                for (const [loanId, transactions] of newTransactionsByLoan) {
                    const index = transactions.findIndex(t => t.id === transactionId);
                    if (index !== -1) {
                        const updatedTransactions = [...transactions];
                        updatedTransactions[index] = updated;
                        newTransactionsByLoan.set(loanId, updatedTransactions);
                        break;
                    }
                }
                return {
                    transactionsByLoan: newTransactionsByLoan,
                    loading: false,
                };
            });

            return updated;
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to update transaction',
            });
            throw error;
        }
    },

    deleteTransaction: async (transactionId: string) => {
        set({ loading: true, error: null });

        try {
            await transactionRepo.delete(transactionId);

            // Remove from local state
            set((state) => {
                const newTransactionsByLoan = new Map(state.transactionsByLoan);
                for (const [loanId, transactions] of newTransactionsByLoan) {
                    const filtered = transactions.filter(t => t.id !== transactionId);
                    if (filtered.length !== transactions.length) {
                        newTransactionsByLoan.set(loanId, filtered);
                        break;
                    }
                }
                return {
                    transactionsByLoan: newTransactionsByLoan,
                    loading: false,
                };
            });
        } catch (error) {
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to delete transaction',
            });
            throw error;
        }
    },
}));
