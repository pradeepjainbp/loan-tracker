/**
 * Interest calculation tests
 */

import {
    calculateSimpleInterest,
    calculateCompoundInterest,
    calculateInterestAccrued,
} from '../../utils/calculations/interest';

describe('Interest Calculations', () => {
    describe('calculateSimpleInterest', () => {
        it('should calculate simple interest for a year', () => {
            // $10,000 at 10% for 1 year = $1,000
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2025-01-01');
            const result = calculateSimpleInterest(10000, 0.10, startDate, endDate, 'year');
            expect(result).toBeCloseTo(1000, 0);
        });

        it('should calculate simple interest for 6 months', () => {
            // $10,000 at 12% for 6 months = $600
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-07-01');
            const result = calculateSimpleInterest(10000, 0.12, startDate, endDate, 'year');
            expect(result).toBeCloseTo(600, -1); // ~600
        });

        it('should handle monthly rate', () => {
            // $10,000 at 1% per month for 3 months = $300
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-04-01');
            const result = calculateSimpleInterest(10000, 0.01, startDate, endDate, 'month');
            expect(result).toBeCloseTo(300, 0);
        });

        it('should return 0 for zero principal', () => {
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2025-01-01');
            const result = calculateSimpleInterest(0, 0.10, startDate, endDate, 'year');
            expect(result).toBe(0);
        });

        it('should return 0 when end date equals start date', () => {
            const date = new Date('2024-01-01');
            const result = calculateSimpleInterest(10000, 0.10, date, date, 'year');
            expect(result).toBe(0);
        });
    });

    describe('calculateCompoundInterest', () => {
        it('should calculate compound interest monthly', () => {
            // $10,000 at 12% annual for 1 year compounded monthly
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2025-01-01');
            const result = calculateCompoundInterest(10000, 0.12, startDate, endDate, 'year', 'monthly');
            expect(result).toBeCloseTo(1268, -1); // ~1268
        });

        it('should handle yearly compounding', () => {
            // $10,000 at 10% for 2 years compounded yearly = ~2100
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2026-01-01');
            const result = calculateCompoundInterest(10000, 0.10, startDate, endDate, 'year', 'yearly');
            expect(result).toBeCloseTo(2100, -1);
        });

        it('should return 0 for zero principal', () => {
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2025-01-01');
            const result = calculateCompoundInterest(0, 0.10, startDate, endDate, 'year', 'monthly');
            expect(result).toBe(0);
        });
    });

    describe('calculateInterestAccrued', () => {
        it('should return 0 for no interest type', () => {
            const result = calculateInterestAccrued(
                10000,
                'none',
                null,
                null,
                null,
                new Date('2024-01-01'),
                new Date('2024-12-31')
            );
            expect(result).toBe(0);
        });

        it('should calculate simple interest', () => {
            const result = calculateInterestAccrued(
                10000,
                'simple',
                0.10,
                'year',
                null,
                new Date('2024-01-01'),
                new Date('2024-12-31')
            );
            expect(result).toBeCloseTo(1000, -1); // ~1000
        });

        it('should calculate compound interest', () => {
            const result = calculateInterestAccrued(
                10000,
                'compound',
                0.12,
                'year',
                'monthly',
                new Date('2024-01-01'),
                new Date('2024-12-31')
            );
            expect(result).toBeCloseTo(1268, -1); // ~1268
        });

        it('should handle null rate gracefully', () => {
            const result = calculateInterestAccrued(
                10000,
                'simple',
                null,
                'year',
                null,
                new Date('2024-01-01'),
                new Date('2024-12-31')
            );
            expect(result).toBe(0);
        });
    });
});
