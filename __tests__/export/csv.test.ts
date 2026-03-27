/**
 * CSV export tests
 */

import { loansToCSV, transactionsToCSV } from '../../utils/export/csv';
import type { Loan, Transaction } from '../../types/domain';

// Helper to create a complete transaction object
function createTransaction(overrides: Partial<Transaction> = {}): Transaction {
    return {
        id: 'txn-1',
        loan_id: 'loan-1',
        txn_type: 'repayment',
        txn_date: '2024-02-01',
        amount: 10000,
        split_principal: 8000,
        split_interest: 2000,
        payment_method: 'upi',
        reference: 'UPI123',
        notes: 'First payment',
        reversed_txn_id: null,
        client_id: 'client-1',
        edit_window_minutes: 10,
        locked_at: null,
        created_by: 'user-1',
        created_at: '2024-02-01T00:00:00Z',
        updated_at: '2024-02-01T00:00:00Z',
        ...overrides,
    };
}

describe('CSV Export', () => {
    describe('loansToCSV', () => {
        it('should generate CSV headers', () => {
            const csv = loansToCSV({ loans: [] });
            expect(csv).toContain('Loan Name');
            expect(csv).toContain('Currency');
            expect(csv).toContain('Principal');
            expect(csv).toContain('Interest Type');
        });

        it('should include loan data', () => {
            const loans: Loan[] = [
                {
                    id: 'loan-1',
                    currency: 'INR',
                    principal_initial: 50000,
                    interest_type: 'simple',
                    interest_rate: 0.10,
                    interest_rate_period: 'year',
                    compounding_frequency: null,
                    start_date: '2024-01-01',
                    due_date: '2024-12-31',
                    status: 'active',
                    tags: ['personal'],
                    notes: 'Test loan',
                    timezone: 'Asia/Kolkata',
                    created_by: 'user-1',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z',
                },
            ];

            const csv = loansToCSV({ loans });
            expect(csv).toContain('Test loan');
            expect(csv).toContain('INR');
            expect(csv).toContain('50000');
            expect(csv).toContain('simple');
        });

        it('should handle multiple loans', () => {
            const loans: Loan[] = [
                {
                    id: 'loan-1',
                    currency: 'INR',
                    principal_initial: 50000,
                    interest_type: 'none',
                    interest_rate: null,
                    interest_rate_period: null,
                    compounding_frequency: null,
                    start_date: '2024-01-01',
                    due_date: null,
                    status: 'active',
                    tags: [],
                    notes: 'Loan One',
                    timezone: 'Asia/Kolkata',
                    created_by: 'user-1',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-01T00:00:00Z',
                },
                {
                    id: 'loan-2',
                    currency: 'USD',
                    principal_initial: 1000,
                    interest_type: 'compound',
                    interest_rate: 0.05,
                    interest_rate_period: 'month',
                    compounding_frequency: 'monthly',
                    start_date: '2024-06-01',
                    due_date: null,
                    status: 'active',
                    tags: [],
                    notes: 'Loan Two',
                    timezone: 'America/New_York',
                    created_by: 'user-1',
                    created_at: '2024-06-01T00:00:00Z',
                    updated_at: '2024-06-01T00:00:00Z',
                },
            ];

            const csv = loansToCSV({ loans });
            const lines = csv.split('\n');
            expect(lines.length).toBe(3); // 1 header + 2 data rows
        });
    });

    describe('transactionsToCSV', () => {
        it('should generate CSV headers', () => {
            const csv = transactionsToCSV([], 'INR');
            expect(csv).toContain('Date');
            expect(csv).toContain('Type');
            expect(csv).toContain('Amount');
        });

        it('should include transaction data', () => {
            const transactions = [createTransaction()];

            const csv = transactionsToCSV(transactions, 'INR');
            expect(csv).toContain('repayment');
            expect(csv).toContain('UPI123');
        });
    });
});
