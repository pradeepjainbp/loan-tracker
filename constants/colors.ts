/**
 * Color constants for LoanTracker
 * Role colors as defined in SPEC.md
 */

// Role colors (non-negotiable from spec)
export const ROLE_COLORS = {
    lent: '#10B981',      // Green - "I Lent"
    borrowed: '#EF4444',  // Red - "I Borrowed"
    observer: '#3B82F6',  // Blue - "Observer"
} as const;

// Status colors
export const STATUS_COLORS = {
    active: '#10B981',    // Green
    overdue: '#EF4444',   // Red
    dueSoon: '#F59E0B',   // Amber/Yellow
    settled: '#6B7280',   // Gray
    closed: '#6B7280',    // Gray
} as const;

// Theme colors
export const LIGHT_THEME = {
    primary: '#6366F1',       // Indigo
    primaryContainer: '#E0E7FF',
    secondary: '#10B981',     // Emerald
    secondaryContainer: '#D1FAE5',
    background: '#FFFFFF',
    surface: '#F9FAFB',
    surfaceVariant: '#F3F4F6',
    error: '#EF4444',
    errorContainer: '#FEE2E2',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#111827',
    onSurface: '#1F2937',
    onSurfaceVariant: '#6B7280',
    outline: '#D1D5DB',
    shadow: '#000000',
} as const;

export const DARK_THEME = {
    primary: '#818CF8',       // Indigo lighter
    primaryContainer: '#3730A3',
    secondary: '#34D399',     // Emerald lighter
    secondaryContainer: '#065F46',
    background: '#111827',
    surface: '#1F2937',
    surfaceVariant: '#374151',
    error: '#F87171',
    errorContainer: '#7F1D1D',
    onPrimary: '#1E1B4B',
    onSecondary: '#022C22',
    onBackground: '#F9FAFB',
    onSurface: '#F3F4F6',
    onSurfaceVariant: '#9CA3AF',
    outline: '#4B5563',
    shadow: '#000000',
} as const;

// Semantic colors
export const SEMANTIC_COLORS = {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
} as const;

export type RoleColorKey = keyof typeof ROLE_COLORS;
export type StatusColorKey = keyof typeof STATUS_COLORS;
