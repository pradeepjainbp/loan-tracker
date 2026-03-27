/**
 * Milestone and due date calculations
 */

import { differenceInDays } from 'date-fns';
import type { Loan } from '@/types/domain';

export type MilestoneType = 'due_soon' | 'overdue' | 'settled' | 'no_due_date' | 'active';

export interface Milestone {
    type: MilestoneType;
    daysRemaining?: number;
    daysOverdue?: number;
    dueDate?: Date;
    settledDate?: Date;
}

/**
 * Calculate next milestone for a loan
 */
export function calculateMilestone(loan: Loan): Milestone {
    // Already settled
    if (loan.status === 'settled' || loan.status === 'closed') {
        return {
            type: 'settled',
            settledDate: new Date(loan.updated_at),
        };
    }

    // No due date
    if (!loan.due_date) {
        return { type: 'no_due_date' };
    }

    const dueDate = new Date(loan.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysUntilDue = differenceInDays(dueDate, today);

    // Overdue
    if (daysUntilDue < 0) {
        return {
            type: 'overdue',
            daysOverdue: Math.abs(daysUntilDue),
            dueDate,
        };
    }

    // Due soon (within 7 days)
    if (daysUntilDue <= 7) {
        return {
            type: 'due_soon',
            daysRemaining: daysUntilDue,
            dueDate,
        };
    }

    // Active with due date
    return {
        type: 'active',
        daysRemaining: daysUntilDue,
        dueDate,
    };
}

/**
 * Get loans that need attention
 */
export function getLoansMilestoneStatus(
    loans: Loan[]
): { dueSoon: Loan[]; overdue: Loan[]; recentlySettled: Loan[] } {
    const dueSoon: Loan[] = [];
    const overdue: Loan[] = [];
    const recentlySettled: Loan[] = [];

    for (const loan of loans) {
        const milestone = calculateMilestone(loan);

        switch (milestone.type) {
            case 'due_soon':
                dueSoon.push(loan);
                break;
            case 'overdue':
                overdue.push(loan);
                break;
            case 'settled':
                // Recently = within last 7 days
                const settledDaysAgo = differenceInDays(
                    new Date(),
                    milestone.settledDate!
                );
                if (settledDaysAgo <= 7) {
                    recentlySettled.push(loan);
                }
                break;
        }
    }

    return { dueSoon, overdue, recentlySettled };
}
