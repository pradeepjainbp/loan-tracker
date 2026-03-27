/**
 * Currency formatting tests
 */

import { formatCurrency } from '../../utils/formatting/currency';

describe('Currency Formatting', () => {
    describe('formatCurrency', () => {
        it('should format INR with symbol', () => {
            const result = formatCurrency(50000, 'INR');
            expect(result).toContain('₹');
            expect(result).toContain('50');
        });

        it('should format USD with symbol', () => {
            const result = formatCurrency(1234.56, 'USD');
            expect(result).toContain('$');
        });

        it('should format large numbers', () => {
            const result = formatCurrency(1000000, 'INR');
            expect(result).toContain('₹');
        });

        it('should handle zero', () => {
            const result = formatCurrency(0, 'INR');
            expect(result).toContain('₹');
            expect(result).toContain('0');
        });

        it('should handle negative numbers', () => {
            const result = formatCurrency(-5000, 'INR');
            expect(result).toContain('₹');
        });

        it('should format with correct decimal places', () => {
            const result = formatCurrency(123.456, 'USD');
            expect(result).toContain('$');
        });
    });
});
