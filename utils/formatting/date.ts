/**
 * Date formatting utilities
 */

import { format, formatDistanceToNow, parseISO } from 'date-fns';

export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

const FORMAT_MAP: Record<DateFormat, string> = {
    'DD/MM/YYYY': 'dd/MM/yyyy',
    'MM/DD/YYYY': 'MM/dd/yyyy',
    'YYYY-MM-DD': 'yyyy-MM-dd',
};

/**
 * Format date according to user preference
 */
export function formatDate(
    date: Date | string,
    userFormat: DateFormat = 'DD/MM/YYYY'
): string {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, FORMAT_MAP[userFormat]);
}

/**
 * Format relative time (e.g., "2 days ago")
 */
export function formatRelative(date: Date | string): string {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return formatDistanceToNow(dateObj, { addSuffix: true });
}

/**
 * Format for display in UI
 */
export function formatDisplayDate(
    date: Date | string,
    _userFormat: DateFormat = 'DD/MM/YYYY'
): string {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'MMM d, yyyy'); // e.g., "Jan 15, 2024"
}

/**
 * Format date for API (ISO format)
 */
export function formatApiDate(date: Date): string {
    return format(date, 'yyyy-MM-dd');
}
