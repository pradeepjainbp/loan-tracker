/**
 * Date formatting tests
 */

import { formatDate, formatRelative, formatDisplayDate, formatApiDate } from '../../utils/formatting/date';

describe('Date Formatting', () => {
    describe('formatDate', () => {
        it('should format date in DD/MM/YYYY by default', () => {
            const result = formatDate('2024-12-25');
            expect(result).toBe('25/12/2024');
        });

        it('should format date in MM/DD/YYYY', () => {
            const result = formatDate('2024-12-25', 'MM/DD/YYYY');
            expect(result).toBe('12/25/2024');
        });

        it('should format date in YYYY-MM-DD', () => {
            const result = formatDate('2024-12-25', 'YYYY-MM-DD');
            expect(result).toBe('2024-12-25');
        });

        it('should handle Date objects', () => {
            const result = formatDate(new Date('2024-06-15'));
            expect(result).toBe('15/06/2024');
        });
    });

    describe('formatRelative', () => {
        it('should return relative time string', () => {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            const result = formatRelative(yesterday);
            expect(result).toMatch(/day|hour/i);
        });

        it('should handle ISO strings', () => {
            const date = new Date();
            date.setMinutes(date.getMinutes() - 30);

            const result = formatRelative(date.toISOString());
            expect(result).toMatch(/minute|hour/i);
        });
    });

    describe('formatDisplayDate', () => {
        it('should format date for display', () => {
            const result = formatDisplayDate('2024-12-25');
            expect(result).toBe('Dec 25, 2024');
        });

        it('should handle Date objects', () => {
            const result = formatDisplayDate(new Date('2024-01-15'));
            expect(result).toBe('Jan 15, 2024');
        });
    });

    describe('formatApiDate', () => {
        it('should format date for API in yyyy-MM-dd', () => {
            const result = formatApiDate(new Date('2024-12-25'));
            expect(result).toBe('2024-12-25');
        });
    });
});
