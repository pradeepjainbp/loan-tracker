/**
 * Balance calculation tests
 */

import { calculateBalance, calculatePaymentSplit, calculateProgress } from '../../utils/calculations/balance';
import type { Loan, Transaction } from '../../types/domain';

// Helper to create a complete transaction object
function createTransaction(overrides: Partial<Transaction> = {}): Transaction {
    return {
        id: 'txn-1',
        loan_id: 'loan-1',
        txn_type: 'repayment',
        txn_date: '2024-02-01',
        amount: 10000,
        split_principal: 10000,
        split_interest: 0,
        payment_method: 'bank',
        reference: null,
        notes: null,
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

describe('Balance Calculations', () => {
    const baseLoan: Loan = {
        id: 'loan-1',
        currency: 'INR',
        principal_initial: 100000,
        interest_type: 'none',
        interest_rate: null,
        interest_rate_period: null,
        compounding_frequency: null,
        start_date: '2024-01-01',
        due_date: null,
        status: 'active',
        tags: [],
        notes: 'Test loan',
        timezone: 'Asia/Kolkata',
        created_by: 'user-1',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
    };

    describe('calculateBalance', () => {
        it('should return initial principal with no transactions', () => {
            const result = calculateBalance(baseLoan, []);

            expect(result.principalOutstanding).toBe(100000);
            expect(result.totalRepaidPrincipal).toBe(0);
            expect(result.totalRepaidInterest).toBe(0);
        });

        it('should subtract repayments from principal', () => {
            const transactions = [
                createTransaction({ amount: 20000, split_principal: 20000, split_interest: 0 }),
            ];

            const result = calculateBalance(baseLoan, transactions);

            expect(result.principalOutstanding).toBe(80000);
            expect(result.totalRepaidPrincipal).toBe(20000);
        });

        it('should handle multiple repayments', () => {
            const transactions = [
                createTransaction({ id: 'txn-1', amount: 30000, split_principal: 30000, split_interest: 0 }),
                createTransaction({ id: 'txn-2', txn_date: '2024-03-01', amount: 25000, split_principal: 25000, split_interest: 0 }),
            ];

            const result = calculateBalance(baseLoan, transactions);

            expect(result.principalOutstanding).toBe(45000);
            expect(result.totalRepaidPrincipal).toBe(55000);
        });

        it('should not go below zero for overpayment', () => {
            const transactions = [
                createTransaction({ amount: 150000, split_principal: 150000, split_interest: 0 }),
            ];

            const result = calculateBalance(baseLoan, transactions);

            expect(result.principalOutstanding).toBe(0);
        });
    });

    describe('calculatePaymentSplit', () => {
        it('should apply payment to interest first', () => {
            const result = calculatePaymentSplit(5000, 2000);

            expect(result.interest).toBe(2000);
            expect(result.principal).toBe(3000);
        });

        it('should handle payment less than interest owed', () => {
            const result = calculatePaymentSplit(1000, 2000);

            expect(result.interest).toBe(1000);
            expect(result.principal).toBe(0);
        });

        it('should handle zero interest owed', () => {
            const result = calculatePaymentSplit(5000, 0);

            expect(result.interest).toBe(0);
            expect(result.principal).toBe(5000);
        });
    });

    describe('calculateProgress', () => {
        it('should calculate correct progress percentage', () => {
            const result = calculateProgress(100000, 25000);
            expect(result).toBe(25);
        });

        it('should cap at 100%', () => {
            const result = calculateProgress(100000, 150000);
            expect(result).toBe(100);
        });

        it('should return 100 for zero principal', () => {
            const result = calculateProgress(0, 0);
            expect(result).toBe(100);
        });

        it('should return 0 for no repayment', () => {
            const result = calculateProgress(100000, 0);
            expect(result).toBe(0);
        });
    });
});
