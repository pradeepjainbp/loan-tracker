/**
 * Currency formatting utilities
 */

const CURRENCY_SYMBOLS: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
};

/**
 * Format amount with currency symbol
 * Always displays 2 decimal places
 */
export function formatCurrency(
    amount: number,
    currency: string = 'INR',
    options: { showSymbol?: boolean; compact?: boolean } = {}
): string {
    const { showSymbol = true, compact = false } = options;

    // Round to 2 decimal places for display
    const rounded = Math.round(amount * 100) / 100;

    let formatted: string;

    if (compact && Math.abs(rounded) >= 100000) {
        // Show in lakhs for INR, millions for others
        if (currency === 'INR') {
            formatted = (rounded / 100000).toFixed(1) + 'L';
        } else {
            formatted = (rounded / 1000000).toFixed(1) + 'M';
        }
    } else {
        formatted = rounded.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    if (showSymbol) {
        const symbol = CURRENCY_SYMBOLS[currency] || currency;
        return `${symbol}${formatted}`;
    }

    return formatted;
}

/**
 * Format number input with locale-specific separators
 * INR: Uses Indian numbering (12,34,567)
 * Others: Uses Western numbering (1,234,567)
 */
export function formatNumberInput(value: string, currency: string = 'INR'): string {
    // Remove all non-numeric characters except decimal point
    const cleaned = value.replace(/[^\d.]/g, '');

    // Split into integer and decimal parts
    const parts = cleaned.split('.');
    let integerPart = parts[0];
    const decimalPart = parts[1];

    if (!integerPart) return '';

    // Format based on currency
    if (currency === 'INR') {
        // Indian numbering: last 3 digits, then groups of 2
        // Example: 12,34,567
        const lastThree = integerPart.slice(-3);
        const remaining = integerPart.slice(0, -3);

        if (remaining) {
            const formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
            integerPart = formatted + ',' + lastThree;
        } else {
            integerPart = lastThree;
        }
    } else {
        // Western numbering: groups of 3
        // Example: 1,234,567
        integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    // Add decimal part if it exists
    return decimalPart !== undefined ? `${integerPart}.${decimalPart}` : integerPart;
}

/**
 * Parse currency input string to number
 */
export function parseCurrencyInput(input: string): number | null {
    // Remove currency symbols and commas
    const cleaned = input.replace(/[₹$€£,\s]/g, '');
    const parsed = parseFloat(cleaned);

    return isNaN(parsed) ? null : parsed;
}
