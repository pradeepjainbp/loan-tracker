/**
 * Interest calculation functions
 * 
 * Rules:
 * - Always calculate from start_date, never accumulate
 * - Use 6 decimal precision internally
 * - Simple: principal × rate × periods
 * - Compound: principal × (1 + rate)^periods - principal
 */

import { differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
import type { InterestPeriod, CompoundingFrequency } from '@/types/domain';

/**
 * Calculate number of periods between two dates
 */
export function calculatePeriods(
    startDate: Date,
    endDate: Date,
    period: InterestPeriod
): number {
    if (endDate <= startDate) return 0;

    switch (period) {
        case 'day':
            return differenceInDays(endDate, startDate);
        case 'month':
            return differenceInMonths(endDate, startDate) +
                (differenceInDays(endDate, startDate) % 30) / 30;
        case 'year':
            return differenceInYears(endDate, startDate) +
                (differenceInDays(endDate, startDate) % 365) / 365;
    }
}

/**
 * Calculate simple interest
 * 
 * Formula: I = P × r × t
 * Where:
 *   P = principal
 *   r = rate per period (decimal, e.g., 0.01 for 1%)
 *   t = number of periods
 */
export function calculateSimpleInterest(
    principal: number,
    ratePerPeriod: number,
    startDate: Date,
    endDate: Date,
    period: InterestPeriod
): number {
    if (principal <= 0 || ratePerPeriod <= 0) return 0;

    const periods = calculatePeriods(startDate, endDate, period);
    const interest = principal * ratePerPeriod * periods;

    // Round to 6 decimal places
    return Math.round(interest * 1000000) / 1000000;
}

/**
 * Calculate compound interest
 * 
 * Formula: I = P × (1 + r)^n - P
 * Where:
 *   P = principal
 *   r = rate per compounding period
 *   n = number of compounding periods
 */
export function calculateCompoundInterest(
    principal: number,
    ratePerPeriod: number,
    startDate: Date,
    endDate: Date,
    ratePeriod: InterestPeriod,
    compoundingFrequency: CompoundingFrequency
): number {
    if (principal <= 0 || ratePerPeriod <= 0) return 0;

    // Convert rate to compounding frequency rate
    const ratePerCompound = convertRateToFrequency(
        ratePerPeriod,
        ratePeriod,
        compoundingFrequency
    );

    // Calculate number of compounding periods
    const compoundPeriods = calculateCompoundingPeriods(
        startDate,
        endDate,
        compoundingFrequency
    );

    const interest = principal * Math.pow(1 + ratePerCompound, compoundPeriods) - principal;

    // Round to 6 decimal places
    return Math.round(interest * 1000000) / 1000000;
}

/**
 * Convert rate from one period to another
 */
function convertRateToFrequency(
    rate: number,
    fromPeriod: InterestPeriod,
    toFrequency: CompoundingFrequency
): number {
    // First convert to daily rate
    let dailyRate: number;
    switch (fromPeriod) {
        case 'day':
            dailyRate = rate;
            break;
        case 'month':
            dailyRate = rate / 30;
            break;
        case 'year':
            dailyRate = rate / 365;
            break;
    }

    // Then convert to target frequency
    switch (toFrequency) {
        case 'daily':
            return dailyRate;
        case 'monthly':
            return dailyRate * 30;
        case 'quarterly':
            return dailyRate * 91.25;
        case 'yearly':
            return dailyRate * 365;
    }
}

/**
 * Calculate number of compounding periods
 */
function calculateCompoundingPeriods(
    startDate: Date,
    endDate: Date,
    frequency: CompoundingFrequency
): number {
    const days = differenceInDays(endDate, startDate);
    if (days <= 0) return 0;

    switch (frequency) {
        case 'daily':
            return days;
        case 'monthly':
            return days / 30;
        case 'quarterly':
            return days / 91.25;
        case 'yearly':
            return days / 365;
    }
}

/**
 * Calculate total interest accrued for a loan
 */
export function calculateInterestAccrued(
    principal: number,
    interestType: 'none' | 'simple' | 'compound',
    rate: number | null,
    ratePeriod: InterestPeriod | null,
    compoundingFrequency: CompoundingFrequency | null,
    startDate: Date,
    asOfDate: Date = new Date()
): number {
    if (interestType === 'none' || rate === null || ratePeriod === null) {
        return 0;
    }

    if (interestType === 'simple') {
        return calculateSimpleInterest(principal, rate, startDate, asOfDate, ratePeriod);
    }

    if (interestType === 'compound' && compoundingFrequency !== null) {
        return calculateCompoundInterest(
            principal,
            rate,
            startDate,
            asOfDate,
            ratePeriod,
            compoundingFrequency
        );
    }

    return 0;
}
