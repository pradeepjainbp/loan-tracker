import { useEffect, useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { Button, Card, Chip, Divider, FAB, IconButton, ProgressBar } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { useLoansStore } from '@/stores/loansStore';
import { useLedgerStore } from '@/stores/ledgerStore';
import { formatCurrency } from '@/utils/formatting/currency';
import { formatDate } from '@/utils/formatting/date';
import { calculateBalance } from '@/utils/calculations/balance';
import { calculateInterestAccrued } from '@/utils/calculations/interest';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { SIZES } from '@/constants/sizes';
import type { Transaction } from '@/types/domain';

export default function LoanDetailScreen() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId: string }>();
    const { user } = useAuthStore();
    const { loans, parties, loading: loansLoading, fetchLoanById, deleteLoan } = useLoansStore();
    const { transactionsByLoan, loading: ledgerLoading, fetchTransactions } = useLedgerStore();

    const loan = loans.get(loanId || '');
    const loanParties = parties.get(loanId || '') || [];
    const loanTransactions = transactionsByLoan.get(loanId || '') || [];

    const [userRole, setUserRole] = useState<'lent' | 'borrowed' | 'observer'>('lent');
    const [userPermission, setUserPermission] = useState<'admin' | 'editor' | 'viewer'>('viewer');

    useEffect(() => {
        if (loanId) {
            fetchLoanById(loanId);
            fetchTransactions(loanId);
        }
    }, [loanId]);

    useEffect(() => {
        // Find specifically the current user's active party
        const userParty = loanParties.find((p) => p.user_id === user?.id && p.status === 'active');
        if (userParty) {
            setUserPermission(userParty.permission);
            switch (userParty.relationship) {
                case 'lender': setUserRole('lent'); break;
                case 'borrower': setUserRole('borrowed'); break;
                case 'observer': setUserRole('observer'); break;
            }
        }
    }, [loanParties, user]);

    const handleRefresh = useCallback(async () => {
        if (loanId) {
            await Promise.all([
                fetchLoanById(loanId),
                fetchTransactions(loanId),
            ]);
        }
    }, [loanId, fetchLoanById, fetchTransactions]);

    const handleRecordPayment = () => {
        router.push(`/modals/record-payment?loanId=${loanId}`);
    };

    const handleEditTransaction = (transactionId: string) => {
        router.push(`/modals/edit-transaction?loanId=${loanId}&transactionId=${transactionId}`);
    };

    const handleDeleteLoan = () => {
        if (typeof window !== 'undefined') {
            if (window.confirm('⚠️ Are you sure you want to delete this loan?\n\nThis will permanently delete:\n• The loan record\n• All transactions\n• All history\n\nThis action cannot be undone!')) {
                performDeleteLoan();
            }
        } else {
            Alert.alert(
                'Delete Loan',
                '⚠️ Are you sure you want to delete this loan?\n\nThis will permanently delete the loan record, all transactions, and all history. This action cannot be undone!',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: performDeleteLoan },
                ]
            );
        }
    };

    const performDeleteLoan = async () => {
        try {
            await deleteLoan(loanId!);
            router.push('/(tabs)/dashboard');
        } catch (error) {
            console.error('Delete loan error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to delete loan';
            if (typeof window !== 'undefined') {
                window.alert('Error: ' + errorMessage);
            } else {
                Alert.alert('Error', errorMessage);
            }
        }
    };

    const isLoading = loansLoading || ledgerLoading;

    if (!loan) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.centered}>
                    <Text style={styles.errorText}>Loan not found</Text>
                    <Button mode="contained" onPress={() => router.back()}>
                        Go Back
                    </Button>
                </View>
            </SafeAreaView>
        );
    }


    // Calculate balance using the actual function signature
    const balance = calculateBalance(loan, loanTransactions);

    const roleColors = {
        lent: { bg: '#DCFCE7', text: '#166534', accent: '#22C55E' },
        borrowed: { bg: '#FEE2E2', text: '#991B1B', accent: '#EF4444' },
        observer: { bg: '#DBEAFE', text: '#1E40AF', accent: '#3B82F6' },
    };

    const colors = roleColors[userRole];
    const totalPaid = balance.totalRepaidPrincipal + balance.totalRepaidInterest;
    const repaymentProgress = loan.principal_initial > 0
        ? balance.totalRepaidPrincipal / loan.principal_initial
        : 0;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Breadcrumb Navigation */}
            <Breadcrumb
                items={[
                    { label: 'Loans', path: '/(tabs)/loans' },
                    { label: loan.notes || 'Loan Details' },
                ]}
            />

            {/* Header */}
            <View style={styles.header}>
                <IconButton
                    icon="arrow-left"
                    size={24}
                    onPress={() => router.back()}
                />
                <Text style={styles.headerTitle}>Loan Details</Text>
                <IconButton
                    icon="share-variant"
                    size={24}
                    onPress={() => router.push(`/loan/${loanId}/share`)}
                />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} />
                }
            >
                {/* Role Badge & Amount */}
                <View style={[styles.heroCard, { backgroundColor: colors.bg }]}>
                    <Chip
                        style={[styles.roleBadge, { backgroundColor: colors.accent }]}
                        textStyle={styles.roleBadgeText}
                    >
                        {userRole === 'lent' ? 'I LENT' : userRole === 'borrowed' ? 'I BORROWED' : 'OBSERVER'}
                    </Chip>
                    <Text style={[styles.counterparty, { color: colors.text }]}>
                        {loan.display_name || loan.notes || 'Unnamed Loan'}
                    </Text>
                    <Text style={[styles.heroAmount, { color: colors.text }]}>
                        {formatCurrency(balance.totalOutstanding, loan.currency)}
                    </Text>
                    <Text style={styles.heroSubtext}>
                        Total Outstanding
                    </Text>
                </View>

                {/* Balance Breakdown */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.cardTitle}>Balance Breakdown</Text>
                        <Divider style={styles.divider} />

                        <View style={styles.row}>
                            <Text style={styles.label}>Principal Outstanding</Text>
                            <Text style={styles.value}>
                                {formatCurrency(balance.principalOutstanding, loan.currency)}
                            </Text>
                        </View>

                        <View style={styles.row}>
                            <Text style={styles.label}>Interest Accrued</Text>
                            <Text style={styles.value}>
                                {formatCurrency(balance.interestAccrued, loan.currency)}
                            </Text>
                        </View>

                        <Divider style={styles.divider} />

                        <View style={styles.row}>
                            <Text style={styles.labelGreen}>Total Paid</Text>
                            <Text style={styles.valueGreen}>
                                {formatCurrency(totalPaid, loan.currency)}
                            </Text>
                        </View>

                        <View style={styles.row}>
                            <Text style={styles.labelBold}>Total Outstanding</Text>
                            <Text style={[styles.valueBold, { color: colors.accent }]}>
                                {formatCurrency(balance.totalOutstanding, loan.currency)}
                            </Text>
                        </View>

                        {/* Progress Bar */}
                        <View style={styles.progressContainer}>
                            <Text style={styles.progressLabel}>
                                {(repaymentProgress * 100).toFixed(0)}% Repaid
                            </Text>
                            <ProgressBar
                                progress={Math.min(repaymentProgress, 1)}
                                color={colors.accent}
                                style={styles.progressBar}
                            />
                        </View>
                    </Card.Content>
                </Card>

                {/* Loan Details */}
                <Card style={styles.card}>
                    <Card.Content>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.cardTitle}>Loan Details</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {userPermission !== 'viewer' && (
                                    <IconButton
                                        icon="pencil"
                                        size={20}
                                        onPress={() => router.push(`/modals/create-loan?loanId=${loanId}`)}
                                        iconColor="#6366F1"
                                    />
                                )}
                                {userPermission === 'admin' && (
                                    <IconButton
                                        icon="delete"
                                        size={20}
                                        onPress={() => handleDeleteLoan()}
                                        iconColor="#DC2626"
                                    />
                                )}
                            </View>
                        </View>
                        <Divider style={styles.divider} />

                        <View style={styles.row}>
                            <Text style={styles.label}>Original Principal</Text>
                            <Text style={styles.value}>
                                {formatCurrency(loan.principal_initial, loan.currency)}
                            </Text>
                        </View>

                        <View style={styles.row}>
                            <Text style={styles.label}>Start Date</Text>
                            <Text style={styles.value}>{formatDate(loan.start_date)}</Text>
                        </View>

                        {loan.due_date && (
                            <View style={styles.row}>
                                <Text style={styles.label}>Due Date</Text>
                                <Text style={styles.value}>{formatDate(loan.due_date)}</Text>
                            </View>
                        )}

                        <View style={styles.row}>
                            <Text style={styles.label}>Interest Type</Text>
                            <Text style={styles.value}>
                                {loan.interest_type === 'none'
                                    ? 'No Interest'
                                    : loan.interest_type === 'simple'
                                        ? 'Simple'
                                        : loan.compounding_frequency
                                            ? `Compound (${loan.compounding_frequency.charAt(0).toUpperCase() + loan.compounding_frequency.slice(1)})`
                                            : 'Compound'}
                            </Text>
                        </View>

                        {loan.interest_rate && (
                            <>
                                <View style={styles.row}>
                                    <Text style={styles.label}>Interest Rate</Text>
                                    <Text style={styles.value}>
                                        {(loan.interest_rate * 100).toFixed(2)}% per {loan.interest_rate_period}
                                    </Text>
                                </View>

                                {/* Interest Per Day - Creates urgency! */}
                                <View style={[styles.row, { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 8, marginVertical: 4 }]}>
                                    <View>
                                        <Text style={[styles.label, { color: '#92400E', fontWeight: '600' }]}>Interest Per Day ⏰</Text>
                                        <Text style={{ fontSize: 11, color: '#92400E', marginTop: 2 }}>Accumulating daily!</Text>
                                    </View>
                                    <Text style={[styles.value, { color: '#92400E', fontWeight: '700', fontSize: 16 }]}>
                                        {(() => {
                                            // Calculate daily interest on total outstanding balance
                                            const principal = balance.totalOutstanding;
                                            let dailyRate = 0;

                                            if (loan.interest_rate_period === 'day') {
                                                dailyRate = loan.interest_rate;
                                            } else if (loan.interest_rate_period === 'month') {
                                                dailyRate = loan.interest_rate / 30;
                                            } else if (loan.interest_rate_period === 'year') {
                                                dailyRate = loan.interest_rate / 365;
                                            }

                                            const dailyInterest = principal * dailyRate;
                                            return formatCurrency(dailyInterest, loan.currency) + '/day';
                                        })()}
                                    </Text>
                                </View>
                            </>
                        )}

                        <View style={styles.row}>
                            <Text style={styles.label}>Status</Text>
                            <Chip
                                compact
                                style={[
                                    styles.statusChip,
                                    loan.status === 'active'
                                        ? styles.statusActive
                                        : styles.statusClosed
                                ]}
                            >
                                {loan.status.toUpperCase()}
                            </Chip>
                        </View>
                    </Card.Content>
                </Card>

                {/* Recent Transactions */}
                <Card style={styles.card}>
                    <Card.Content>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.cardTitle}>Transaction History</Text>
                            {loanTransactions.length > 3 && (
                                <Button mode="text" compact onPress={() => { }}>
                                    See All
                                </Button>
                            )}
                        </View>
                        <Divider style={styles.divider} />

                        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                            <View style={styles.table}>
                                {/* Table Header */}
                                <View style={[styles.tableRow, styles.tableHeader]}>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 100 }]}>Date</Text>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 120 }]}>Particulars</Text>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 90 }]}>Interest</Text>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 110 }]}>Amount</Text>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 120 }]}>Balance</Text>
                                    <Text style={[styles.tableCell, styles.tableCellHeader, { width: 110 }]}>Per Day Int.</Text>
                                    {userPermission !== 'viewer' && (
                                        <Text style={[styles.tableCell, styles.tableCellHeader, { width: 60 }]}>Edit</Text>
                                    )}
                                </View>

                                {/* Calculate daily rate once */}
                                {(() => {
                                    let dailyRate = 0;
                                    if (loan.interest_rate) {
                                        if (loan.interest_rate_period === 'day') {
                                            dailyRate = loan.interest_rate;
                                        } else if (loan.interest_rate_period === 'month') {
                                            dailyRate = loan.interest_rate / 30;
                                        } else if (loan.interest_rate_period === 'year') {
                                            dailyRate = loan.interest_rate / 365;
                                        }
                                    }

                                    let accruedInterestUnpaid = 0;
                                    let totalPaidIntTable = 0;
                                    let previousDate = new Date(loan.start_date);
                                    let runningPrincipal = loan.principal_initial;

                                    return (
                                        <>
                                            {/* Account Opening Row */}
                                            <View style={styles.tableRow}>
                                                <Text style={[styles.tableCell, { width: 100 }]}>{formatDate(loan.start_date)}</Text>
                                                <Text style={[styles.tableCell, { width: 120 }]}>Account Opening</Text>
                                                <Text style={[styles.tableCell, { width: 90 }]}>-</Text>
                                                <Text style={[styles.tableCell, { width: 110 }]}>-</Text>
                                                <Text style={[styles.tableCell, { width: 120, fontWeight: '600' }]}>
                                                    {formatCurrency(loan.principal_initial, loan.currency)}
                                                </Text>
                                                <Text style={[styles.tableCell, { width: 110, color: '#DC2626', fontWeight: '600' }]}>
                                                    {dailyRate > 0 ? formatCurrency(loan.principal_initial * dailyRate, loan.currency) : '-'}
                                                </Text>
                                                {userPermission !== 'viewer' && (
                                                    <View style={[styles.tableCell, { width: 60 }]} />
                                                )}
                                            </View>

                                            {/* Transaction Rows */}
                                            {
                                                [...loanTransactions].sort((a,b) => new Date(a.txn_date).getTime() - new Date(b.txn_date).getTime()).map((txn: Transaction) => {
                                                    if (txn.txn_type === 'reversal' || txn.reversed_txn_id) return null;
                                                    const txnDate = new Date(txn.txn_date);

                                                    const periodInterest = calculateInterestAccrued(
                                                        runningPrincipal,
                                                        loan.interest_type,
                                                        loan.interest_rate,
                                                        loan.interest_rate_period,
                                                        loan.compounding_frequency,
                                                        previousDate,
                                                        txnDate
                                                    );
                                                    
                                                    accruedInterestUnpaid += periodInterest;

                                                    // Capture balance before payment for Per Day Int. display
                                                    const balanceBeforePayment = runningPrincipal + accruedInterestUnpaid;

                                                    // Apply payment splits properly by dynamically determining it like balance.ts
                                                    let principalChange = 0;
                                                    let interestPaid = 0;
                                                    let totalChange = 0;

                                                    if (txn.txn_type === 'repayment') {
                                                        totalChange = txn.amount;
                                                        totalPaidIntTable += txn.amount;
                                                        interestPaid = Math.min(txn.amount, accruedInterestUnpaid);
                                                        principalChange = -(Math.max(0, txn.amount - interestPaid));
                                                    } else if (txn.txn_type === 'principal_decrease') {
                                                        principalChange = -txn.amount;
                                                    } else if (txn.txn_type === 'principal_increase') {
                                                        principalChange = txn.amount;
                                                    }

                                                    accruedInterestUnpaid -= interestPaid;
                                                    runningPrincipal += principalChange;

                                                    // Balance includes principal + accumulated interest
                                                    const balanceWithInterest = runningPrincipal + accruedInterestUnpaid;

                                                    // Per Day Int. uses pre-payment balance (interest rate that was being charged before this payment)
                                                    const dailyInterest = Math.max(0, balanceBeforePayment) * dailyRate;

                                                    // Update previous date
                                                    previousDate = txnDate;

                                                    return (
                                                        <View key={txn.id} style={styles.tableRow}>
                                                            <Text style={[styles.tableCell, { width: 100 }]}>
                                                                {formatDate(txn.txn_date)}
                                                            </Text>
                                                            <Text style={[styles.tableCell, { width: 120 }]}>
                                                                {txn.txn_type === 'repayment' ? 'Cash Paid' : txn.txn_type}
                                                            </Text>
                                                            <Text style={[styles.tableCell, { width: 90, color: '#DC2626' }]}>
                                                                {periodInterest > 0 ? formatCurrency(periodInterest, loan.currency) : '-'}
                                                            </Text>
                                                            <Text style={[styles.tableCell, { width: 110, color: '#16A34A' }]}>
                                                                ({formatCurrency(totalChange, loan.currency)})
                                                            </Text>
                                                            <Text style={[styles.tableCell, { width: 120, fontWeight: '600' }]}>
                                                                {formatCurrency(Math.max(0, balanceWithInterest), loan.currency)}
                                                            </Text>
                                                            <Text style={[styles.tableCell, { width: 110, color: dailyInterest > 0 ? '#DC2626' : '#6B7280', fontWeight: '600' }]}>
                                                                {dailyRate > 0 ? formatCurrency(dailyInterest, loan.currency) : '-'}
                                                            </Text>
                                                            {userPermission !== 'viewer' && (
                                                                <TouchableOpacity
                                                                    style={[styles.tableCell, { width: 60, alignItems: 'center', justifyContent: 'center' }]}
                                                                    onPress={() => handleEditTransaction(txn.id)}
                                                                >
                                                                    <IconButton icon="pencil" size={18} iconColor="#6366F1" style={{ margin: 0 }} />
                                                                </TouchableOpacity>
                                                            )}
                                                        </View>
                                                    );
                                                })
                                            }

                                            {/* Current Date Row */}
                                            {
                                                (() => {
                                                    const today = new Date();
                                                    
                                                    const additionalInterest = calculateInterestAccrued(
                                                        runningPrincipal,
                                                        loan.interest_type,
                                                        loan.interest_rate,
                                                        loan.interest_rate_period,
                                                        loan.compounding_frequency,
                                                        previousDate,
                                                        today
                                                    );
                                                    
                                                    const tempUnpaid = accruedInterestUnpaid + additionalInterest;
                                                    const currentBalance = runningPrincipal + tempUnpaid;
                                                    const currentDailyInterest = Math.max(0, currentBalance) * dailyRate;

                                                    return (
                                                        <>
                                                            {/* Today Row */}
                                                            <View style={[styles.tableRow, { backgroundColor: '#FFFBEB', borderWidth: 2, borderColor: '#F59E0B' }]}>
                                                                <Text style={[styles.tableCell, { width: 100, fontWeight: '700' }]}>
                                                                    {formatDate(today.toISOString())}
                                                                </Text>
                                                                <Text style={[styles.tableCell, { width: 120, fontWeight: '700' }]}>
                                                                    Today
                                                                </Text>
                                                                <Text style={[styles.tableCell, { width: 90, color: '#DC2626', fontWeight: '700' }]}>
                                                                    {additionalInterest > 0 ? formatCurrency(additionalInterest, loan.currency) : '-'}
                                                                </Text>
                                                                <Text style={[styles.tableCell, { width: 110 }]}>
                                                                    -
                                                                </Text>
                                                                <Text style={[styles.tableCell, { width: 120, fontWeight: '700', color: '#DC2626' }]}>
                                                                    {formatCurrency(Math.max(0, currentBalance), loan.currency)}
                                                                </Text>
                                                                    <Text style={[styles.tableCell, { width: 110, color: '#DC2626', fontWeight: '700' }]}>
                                                                        {dailyRate > 0 ? formatCurrency(currentDailyInterest, loan.currency) : '-'}
                                                                    </Text>
                                                                    {userPermission !== 'viewer' && (
                                                                        <View style={[styles.tableCell, { width: 60 }]} />
                                                                    )}
                                                                </View>

                                                            {/* Total Row */}
                                                            <View style={[styles.tableRow, styles.tableTotalRow]}>
                                                                <Text style={[styles.tableCell, styles.tableCellTotal, { width: 100 }]}>Total</Text>
                                                                <Text style={[styles.tableCell, { width: 120 }]}></Text>
                                                                <Text style={[styles.tableCell, styles.tableCellTotal, { width: 90, color: '#DC2626' }]}>
                                                                    {formatCurrency(balance.interestAccrued + balance.totalRepaidInterest, loan.currency)}
                                                                </Text>
                                                                <Text style={[styles.tableCell, styles.tableCellTotal, { width: 110, color: '#16A34A' }]}>
                                                                    ({formatCurrency(totalPaidIntTable, loan.currency)})
                                                                </Text>
                                                                <Text style={[styles.tableCell, styles.tableCellTotal, { width: 120 }]}>
                                                                    {formatCurrency(Math.max(0, currentBalance), loan.currency)}
                                                                </Text>
                                                                <Text style={[styles.tableCell, styles.tableCellTotal, { width: 110, color: '#DC2626' }]}>
                                                                    {dailyRate > 0 ? formatCurrency(currentDailyInterest, loan.currency) : '-'}
                                                                </Text>
                                                            </View>
                                                        </>
                                                    );
                                                })()
                                            }
                                        </>
                                    );
                                })()}
                            </View>
                        </ScrollView>
                    </Card.Content>
                </Card>

            {/* Spacer for FAB */}
            <View style={{ height: 100 }} />
        </ScrollView>

        {/* FAB for recording payment - Hidden for viewers */}
        {userPermission !== 'viewer' && (
            <FAB
                icon="plus"
                label="Record Payment"
                style={[styles.fab, { backgroundColor: colors.accent }]}
                onPress={handleRecordPayment}
                color="#FFFFFF"
            />
        )}
    </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SIZES.SPACING_XL,
    },
    errorText: {
        fontSize: SIZES.FONT_SIZE_LG,
        color: '#6B7280',
        marginBottom: SIZES.SPACING_LG,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: SIZES.SPACING_SM,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    headerTitle: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: SIZES.SPACING_LG,
    },
    heroCard: {
        borderRadius: 16,
        padding: SIZES.SPACING_XL,
        alignItems: 'center',
        marginBottom: SIZES.SPACING_LG,
    },
    roleBadge: {
        marginBottom: SIZES.SPACING_SM,
    },
    roleBadgeText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: SIZES.FONT_SIZE_XS,
    },
    counterparty: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '500',
        marginBottom: SIZES.SPACING_XS,
    },
    heroAmount: {
        fontSize: 36,
        fontWeight: '700',
        marginBottom: SIZES.SPACING_XS,
    },
    heroSubtext: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    card: {
        marginBottom: SIZES.SPACING_MD,
        borderRadius: 12,
        elevation: 2,
    },
    cardTitle: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
        marginBottom: SIZES.SPACING_SM,
    },
    divider: {
        marginVertical: SIZES.SPACING_SM,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SIZES.SPACING_SM,
    },
    label: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    value: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#111827',
        fontWeight: '500',
    },
    labelBold: {
        fontSize: SIZES.FONT_SIZE_MD,
        color: '#111827',
        fontWeight: '600',
    },
    valueBold: {
        fontSize: SIZES.FONT_SIZE_MD,
        color: '#111827',
        fontWeight: '700',
    },
    labelGreen: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#16A34A',
    },
    valueGreen: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#16A34A',
        fontWeight: '500',
    },
    progressContainer: {
        marginTop: SIZES.SPACING_MD,
    },
    progressLabel: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#6B7280',
        marginBottom: SIZES.SPACING_XS,
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
    },
    statusChip: {
        height: 24,
    },
    statusActive: {
        backgroundColor: '#DCFCE7',
    },
    statusClosed: {
        backgroundColor: '#E5E7EB',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#9CA3AF',
        textAlign: 'center',
        paddingVertical: SIZES.SPACING_LG,
    },
    txnRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SIZES.SPACING_MD,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    txnType: {
        fontSize: SIZES.FONT_SIZE_SM,
        fontWeight: '500',
        color: '#111827',
    },
    txnDate: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#9CA3AF',
        marginTop: 2,
    },
    txnAmount: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#16A34A',
    },
    table: {
        marginTop: SIZES.SPACING_SM,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    tableHeader: {
        backgroundColor: '#1E40AF',
    },
    tableTotalRow: {
        backgroundColor: '#F3F4F6',
        borderTopWidth: 2,
        borderTopColor: '#1E40AF',
    },
    tableCell: {
        padding: 8,
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#111827',
    },
    tableCellHeader: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: SIZES.FONT_SIZE_XS,
    },
    tableCellTotal: {
        fontWeight: '700',
        color: '#111827',
    },
    fab: {
        position: 'absolute',
        right: SIZES.SPACING_LG,
        bottom: SIZES.SPACING_LG,
    },
});
