/**
 * Loan validation tests
 */

import { validateLoanInput, validatePaymentInput } from '../../utils/validation/loan';

describe('Loan Validation', () => {
    describe('validateLoanInput', () => {
        const validInput = {
            currency: 'INR',
            principal_initial: 50000,
            start_date: '2024-01-15',
            interest_type: 'none' as const,
            creator_relationship: 'lender' as const,
            counterparty_name: 'John Doe',
        };

        it('should pass for valid input', () => {
            const result = validateLoanInput(validInput);
            expect(result.valid).toBe(true);
            expect(Object.keys(result.errors)).toHaveLength(0);
        });

        it('should fail for missing currency', () => {
            const result = validateLoanInput({ ...validInput, currency: '' });
            expect(result.valid).toBe(false);
            expect(result.errors.currency).toBeDefined();
        });

        it('should fail for zero principal', () => {
            const result = validateLoanInput({ ...validInput, principal_initial: 0 });
            expect(result.valid).toBe(false);
            expect(result.errors.principal_initial).toBeDefined();
        });

        it('should fail for negative principal', () => {
            const result = validateLoanInput({ ...validInput, principal_initial: -1000 });
            expect(result.valid).toBe(false);
            expect(result.errors.principal_initial).toBeDefined();
        });

        it('should fail for missing start date', () => {
            const result = validateLoanInput({ ...validInput, start_date: '' });
            expect(result.valid).toBe(false);
            expect(result.errors.start_date).toBeDefined();
        });

        it('should fail for missing counterparty name', () => {
            const result = validateLoanInput({ ...validInput, counterparty_name: '' });
            expect(result.valid).toBe(false);
            expect(result.errors.counterparty_name).toBeDefined();
        });

        it('should require interest rate when interest type is simple', () => {
            const input = {
                ...validInput,
                interest_type: 'simple' as const,
                interest_rate: undefined,
            };
            const result = validateLoanInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.interest_rate).toBeDefined();
        });

        it('should require interest rate period when interest type is simple', () => {
            const input = {
                ...validInput,
                interest_type: 'simple' as const,
                interest_rate: 0.10,
                interest_rate_period: undefined,
            };
            const result = validateLoanInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.interest_rate_period).toBeDefined();
        });

        it('should require compounding frequency for compound interest', () => {
            const input = {
                ...validInput,
                interest_type: 'compound' as const,
                interest_rate: 0.10,
                interest_rate_period: 'year' as const,
                compounding_frequency: undefined,
            };
            const result = validateLoanInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.compounding_frequency).toBeDefined();
        });

        it('should pass with full interest configuration', () => {
            const input = {
                ...validInput,
                interest_type: 'compound' as const,
                interest_rate: 0.12,
                interest_rate_period: 'year' as const,
                compounding_frequency: 'monthly' as const,
            };
            const result = validateLoanInput(input);
            expect(result.valid).toBe(true);
        });
    });

    describe('validatePaymentInput', () => {
        it('should fail for zero amount', () => {
            const result = validatePaymentInput({ amount: 0, txn_date: '2024-02-15' });
            expect(result.valid).toBe(false);
            expect(result.errors.amount).toBeDefined();
        });

        it('should fail for negative amount', () => {
            const result = validatePaymentInput({ amount: -500, txn_date: '2024-02-15' });
            expect(result.valid).toBe(false);
            expect(result.errors.amount).toBeDefined();
        });

        it('should fail for missing transaction date', () => {
            const result = validatePaymentInput({ amount: 5000, txn_date: '' });
            expect(result.valid).toBe(false);
            expect(result.errors.txn_date).toBeDefined();
        });

        it('should pass for valid payment', () => {
            const result = validatePaymentInput({ amount: 5000, txn_date: '2024-02-15' });
            expect(result.valid).toBe(true);
        });
    });
});
