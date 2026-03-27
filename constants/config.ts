/**
 * App configuration constants
 */

// Edit window for transactions (in minutes)
export const EDIT_WINDOW_MINUTES = 10;

// Default values
export const DEFAULTS = {
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    timezone: 'Asia/Kolkata',
    interestType: 'none' as const,
} as const;

// Primary currency options with flag colors
export const PRIMARY_CURRENCIES = [
    { code: 'INR', symbol: '₹', name: 'Indian Rupee', color: '#FF9933' }, // Saffron (Indian flag)
    { code: 'USD', symbol: '$', name: 'US Dollar', color: '#B22234' }, // Red (US flag)
    { code: 'EUR', symbol: '€', name: 'Euro', color: '#003399' }, // Blue (EU flag)
    { code: 'GBP', symbol: '£', name: 'British Pound', color: '#012169' }, // Blue (UK flag)
] as const;

// Additional currencies (shown in dropdown)
export const ADDITIONAL_CURRENCIES = [
    { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
    { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
    { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc' },
    { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
    { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
    { code: 'SAR', symbol: 'ر.س', name: 'Saudi Riyal' },
    { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
] as const;

// Legacy export for backwards compatibility
export const CURRENCIES = PRIMARY_CURRENCIES;

// Date format options
export const DATE_FORMATS = [
    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (31/12/2024)' },
    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (12/31/2024)' },
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2024-12-31)' },
] as const;

// Interest rate period options
export const INTEREST_PERIODS = [
    { value: 'day', label: 'per Day' },
    { value: 'month', label: 'per Month' },
    { value: 'year', label: 'per Year' },
] as const;

// Compounding frequency options
export const COMPOUNDING_FREQUENCIES = [
    { value: 'daily', label: 'Daily' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' },
] as const;

// Payment method options
export const PAYMENT_METHODS = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank', label: 'Bank Transfer' },
    { value: 'upi', label: 'UPI' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'other', label: 'Other' },
] as const;

// Financial precision
export const PRECISION = {
    storage: 6,   // Store 6 decimal places
    display: 2,   // Display 2 decimal places
} as const;

// UI thresholds
export const THRESHOLDS = {
    dueSoonDays: 7,       // Days before due date to show "due soon" warning
    maxNeedsAttention: 3, // Max items in "Needs Attention" section
    searchDebounceMs: 300,
} as const;

// Retry configuration
export const RETRY_CONFIG = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
} as const;

// Disclaimer text (mandatory per spec)
export const DISCLAIMER =
    'LoanTracker helps track mutual understanding between people. It is not legal proof or financial advice.';

// App version
export const APP_VERSION = '2.0.0';

