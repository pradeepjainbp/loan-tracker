/**
 * Loan validation functions
 */

import type { CreateLoanInput } from '@/types/api';

export interface ValidationResult {
    valid: boolean;
    errors: Record<string, string>;
}

/**
 * Validate loan creation input
 */
export function validateLoanInput(input: Partial<CreateLoanInput>): ValidationResult {
    const errors: Record<string, string> = {};

    // Principal
    if (input.principal_initial === undefined || input.principal_initial === null) {
        errors.principal_initial = 'Principal amount is required';
    } else if (input.principal_initial <= 0) {
        errors.principal_initial = 'Principal must be greater than 0';
    }

    // Counterparty validation based on creator relationship
    if (input.creator_relationship === 'observer') {
        // Observer mode: validate lender and borrower
        if (!input.lender_name?.trim()) {
            errors.lender_name = "Lender's name is required";
        }
        if (!input.borrower_name?.trim()) {
            errors.borrower_name = "Borrower's name is required";
        }
        // Email validation for lender (if provided)
        if (input.lender_email && !isValidEmail(input.lender_email)) {
            errors.lender_email = 'Please enter a valid email for lender';
        }
        // Email validation for borrower (if provided)
        if (input.borrower_email && !isValidEmail(input.borrower_email)) {
            errors.borrower_email = 'Please enter a valid email for borrower';
        }
    } else {
        // Regular mode: validate counterparty
        if (!input.counterparty_name?.trim()) {
            errors.counterparty_name = 'Counterparty name is required';
        }
        // Email validation (if provided)
        if (input.counterparty_email && !isValidEmail(input.counterparty_email)) {
            errors.counterparty_email = 'Please enter a valid email address';
        }
    }

    // Start date
    if (!input.start_date) {
        errors.start_date = 'Start date is required';
    }

    // Due date must be after start date
    if (input.due_date && input.start_date) {
        if (new Date(input.due_date) < new Date(input.start_date)) {
            errors.due_date = 'Due date must be after start date';
        }
    }

    // Interest validation
    if (input.interest_type !== 'none') {
        if (input.interest_rate === undefined || input.interest_rate === null) {
            errors.interest_rate = 'Interest rate is required';
        } else if (input.interest_rate < 0) {
            errors.interest_rate = 'Interest rate cannot be negative';
        }

        if (!input.interest_rate_period) {
            errors.interest_rate_period = 'Interest period is required';
        }

        if (input.interest_type === 'compound' && !input.compounding_frequency) {
            errors.compounding_frequency = 'Compounding frequency is required for compound interest';
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
    };
}

/**
 * Validate payment input
 */
export function validatePaymentInput(input: {
    amount?: number;
    txn_date?: string;
}): ValidationResult {
    const errors: Record<string, string> = {};

    if (input.amount === undefined || input.amount === null) {
        errors.amount = 'Payment amount is required';
    } else if (input.amount <= 0) {
        errors.amount = 'Payment amount must be greater than 0';
    }

    if (!input.txn_date) {
        errors.txn_date = 'Payment date is required';
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
    };
}

function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
