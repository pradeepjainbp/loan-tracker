/**
 * Enhanced export utilities for complete loan data backup
 * Tabular format for easy use in Excel/Google Sheets
 */

import type { Loan, Transaction, Profile } from '@/types/domain';
import { formatDate } from '@/utils/formatting/date';

export interface ExportableData {
    loans: Array<Loan & { transactions?: Transaction[] }>;
    currentUserProfile?: Profile | null;
}

/**
 * Helper to get display name for user ID
 */
function getDisplayName(userId: string | null | undefined, currentProfile: Profile | null | undefined): string {
    if (!userId) return 'Unknown';
    if (currentProfile && userId === currentProfile.id) {
        return currentProfile.display_name || currentProfile.email || 'You';
    }
    return 'Unknown User';
}

/**
 * Convert loans to tabular CSV format - proper spreadsheet style
 */
export function loansToCSV(data: ExportableData): string {
    const allRows: string[][] = [];

    // LOANS TABLE
    allRows.push(['=== LOANS SUMMARY ===']);
    allRows.push([
        'Loan ID',
        'Dev ID',
        'Counterparty',
        'Currency',
        'Original Principal',
        'Start Date',
        'Due Date',
        'Interest Type',
        'Interest Rate',
        'Rate Period',
        'Compounding',
        'Status',
        'Tags',
        'Notes',
        'Created By',
        'Created At',
        'Updated At'
    ]);

    data.loans.forEach((loan) => {
        allRows.push([
            loan.id,
            loan.dev_id || '',
            loan.display_name || 'N/A',
            loan.currency,
            loan.principal_initial.toString(),
            formatDate(loan.start_date),
            loan.due_date ? formatDate(loan.due_date) : '',
            loan.interest_type,
            loan.interest_rate ? (loan.interest_rate * 100).toFixed(2) + '%' : '',
            loan.interest_rate_period || '',
            loan.compounding_frequency || '',
            loan.status,
            loan.tags.join('; '),
            loan.notes || '',
            getDisplayName(loan.created_by, data.currentUserProfile),
            formatDate(loan.created_at),
            formatDate(loan.updated_at)
        ]);
    });

    // Blank rows between sections
    allRows.push(['']);
    allRows.push(['']);

    // TRANSACTIONS TABLE
    allRows.push(['=== ALL TRANSACTIONS ===']);
    allRows.push([
        'Transaction ID',
        'Loan ID',
        'Loan Counterparty',
        'Transaction Date',
        'Type',
        'Total Amount',
        'Principal Portion',
        'Interest Portion',
        'Payment Method',
        'Reference',
        'Notes',
        'Created By',
        'Created At'
    ]);

    data.loans.forEach((loan) => {
        if (loan.transactions && loan.transactions.length > 0) {
            loan.transactions.forEach((txn) => {
                allRows.push([
                    txn.id,
                    loan.id,
                    loan.display_name || 'N/A',
                    formatDate(txn.txn_date),
                    txn.txn_type,
                    txn.amount.toString(),
                    txn.split_principal.toString(),
                    txn.split_interest.toString(),
                    txn.payment_method || '',
                    txn.reference || '',
                    txn.notes || '',
                    getDisplayName(txn.created_by, data.currentUserProfile),
                    formatDate(txn.created_at)
                ]);
            });
        }
    });

    // Convert to CSV
    const csvContent = allRows
        .map((row) => row.map(escapeCSV).join(','))
        .join('\n');

    return csvContent;
}

/**
 * Escape CSV field
 */
function escapeCSV(field: string): string {
    const stringField = String(field || '');
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
        return `"${stringField.replace(/"/g, '""')}"`;
    }
    return stringField;
}

/**
 * Download CSV file (Web only)
 */
export function downloadCSV(csv: string, filename: string): void {
    if (typeof window === 'undefined') {
        console.warn('CSV download is only available on web');
        return;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}
