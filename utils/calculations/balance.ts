/**
 * Balance calculation functions
 * 
 * Rules:
 * - Outstanding = Principal + Interest Accrued - Total Repaid
 * - Payment application: Interest first, then principal
 */

import type { Transaction, Loan } from '@/types/domain';
import { calculateInterestAccrued } from './interest';

export interface BalanceBreakdown {
    principalOutstanding: number;
    interestAccrued: number;
    totalRepaidPrincipal: number;
    totalRepaidInterest: number;
    totalOutstanding: number;
}

/**
 * Calculate balance breakdown for a loan
 */
export function calculateBalance(
    loan: Loan,
    transactions: Transaction[],
    asOfDate: Date = new Date()
): BalanceBreakdown {
    const sortedTxns = [...transactions].sort((a, b) => 
        new Date(a.txn_date).getTime() - new Date(b.txn_date).getTime()
    );

    let currentPrincipal = loan.principal_initial;
    let accruedInterestUnpaid = 0;
    let totalRepaidPrincipal = 0;
    let totalRepaidInterest = 0;
    let previousDate = new Date(loan.start_date);

    const reversals = transactions.filter(t => t.txn_type === 'reversal');
    const reversedTxnIds = new Set(reversals.map(r => r.reversed_txn_id));

    const applyInterest = (fromDate: Date, toDate: Date) => {
        if (toDate <= fromDate) return;
        const generated = calculateInterestAccrued(
            currentPrincipal,
            loan.interest_type,
            loan.interest_rate,
            loan.interest_rate_period,
            loan.compounding_frequency,
            fromDate,
            toDate
        );
        accruedInterestUnpaid += generated;
    };

    for (const txn of sortedTxns) {
        if (txn.txn_type === 'reversal' || reversedTxnIds.has(txn.id)) continue;
        
        const txnDate = new Date(txn.txn_date);
        if (txnDate > asOfDate) continue;
        
        const effectiveDate = txnDate < previousDate ? previousDate : txnDate;
        applyInterest(previousDate, effectiveDate);
        
        if (txn.txn_type === 'repayment') {
            // Dynamically calculate the split based on currently owed interest!
            const interestPaid = Math.min(txn.amount, accruedInterestUnpaid);
            const principalPaid = Math.max(0, txn.amount - interestPaid);
            
            accruedInterestUnpaid -= interestPaid;
            currentPrincipal -= principalPaid;
            
            totalRepaidInterest += interestPaid;
            totalRepaidPrincipal += principalPaid;
        } else if (txn.txn_type === 'principal_decrease') {
            currentPrincipal -= txn.amount;
        } else if (txn.txn_type === 'principal_increase') {
            currentPrincipal += txn.amount;
        }
        
        previousDate = effectiveDate;
    }

    if (previousDate < asOfDate) {
        applyInterest(previousDate, asOfDate);
    }

    return {
        principalOutstanding: round6(Math.max(0, currentPrincipal)),
        interestAccrued: round6(Math.max(0, accruedInterestUnpaid)),
        totalRepaidPrincipal: round6(totalRepaidPrincipal),
        totalRepaidInterest: round6(totalRepaidInterest),
        totalOutstanding: round6(Math.max(0, currentPrincipal + accruedInterestUnpaid)),
    };
}

/**
 * Calculate payment split (how much goes to interest vs principal)
 */
export function calculatePaymentSplit(
    paymentAmount: number,
    interestOwed: number
): { principal: number; interest: number } {
    // Interest first, then principal
    const interestPortion = Math.min(paymentAmount, interestOwed);
    const principalPortion = paymentAmount - interestPortion;

    return {
        principal: round6(principalPortion),
        interest: round6(interestPortion),
    };
}

/**
 * Calculate progress percentage
 */
export function calculateProgress(
    principalInitial: number,
    totalRepaidPrincipal: number
): number {
    if (principalInitial <= 0) return 100;
    const progress = (totalRepaidPrincipal / principalInitial) * 100;
    return Math.min(100, Math.max(0, Math.round(progress)));
}

/**
 * Round to 6 decimal places
 */
function round6(value: number): number {
    return Math.round(value * 1000000) / 1000000;
}
