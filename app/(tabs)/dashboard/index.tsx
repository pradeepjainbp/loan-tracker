import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Button, FAB } from 'react-native-paper';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { useDashboardStore } from '@/stores/dashboardStore';
import { useLoansStore } from '@/stores/loansStore';
import { SummaryCard } from '@/components/shared/SummaryCard';
import { LoanCard } from '@/components/loan/LoanCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { SIZES } from '@/constants/sizes';
import { DISCLAIMER } from '@/constants/config';

export default function DashboardScreen() {
    const router = useRouter();
    const { profile, user, signOut } = useAuthStore();
    const { aggregates, loading: dashboardLoading, fetchDashboard } = useDashboardStore();
    const { loans, parties, loading: loansLoading, fetchLoans } = useLoansStore();

    // Filter state
    const [filter, setFilter] = useState<'all' | 'lent' | 'borrowed' | 'observer'>('all');

    // Fetch data when screen comes into focus (e.g., after creating a loan)
    useFocusEffect(
        useCallback(() => {
            fetchDashboard();
            fetchLoans();
        }, [fetchDashboard, fetchLoans])
    );

    const handleRefresh = useCallback(async () => {
        await Promise.all([fetchDashboard(), fetchLoans()]);
    }, [fetchDashboard, fetchLoans]);

    const handleSignOut = async () => {
        try {
            await signOut();
            router.replace('/(auth)/login');
        } catch (error) {
            console.error('Sign out error:', error);
        }
    };

    const handleCreateLoan = () => {
        router.push('/modals/create-loan');
    };

    const handleLoanPress = (loanId: string) => {
        router.push(`/loan/${loanId}`);
    };

    const getUserRole = (loanId: string): 'lent' | 'borrowed' | 'observer' => {
        const loanParties = parties.get(loanId) || [];
        const userParty = loanParties.find((p) => p.user_id === user?.id && p.status === 'active');

        if (!userParty) return 'lent'; // default fallback

        switch (userParty.relationship) {
            case 'lender': return 'lent';
            case 'borrower': return 'borrowed';
            case 'observer': return 'observer';
            default: return 'lent';
        }
    };

    const getCounterpartyName = (loanId: string): string => {
        const loanParties = parties.get(loanId) || [];
        const userParty = loanParties.find((p) => p.status === 'active');

        if (!userParty) {
            const loan = loans.get(loanId);
            return loan?.notes || 'Unnamed';
        }

        // Find the counterparty (not the current user)
        const counterparty = loanParties.find(
            (p) => p.status === 'active' && p.relationship !== userParty.relationship
        );

        if (counterparty?.user_id) {
            // If counterparty is a registered user, use their display name or email
            return counterparty.display_name || counterparty.email || 'Unknown User';
        }

        // For invited/unregistered users, use party name or email
        const loan = loans.get(loanId);
        return counterparty?.party_name || counterparty?.email || loan?.notes || 'Unnamed';
    };

    // Filter loans based on selected filter
    const allLoans = Array.from(loans.values());
    const filteredLoans = filter === 'all'
        ? allLoans
        : allLoans.filter(loan => getUserRole(loan.id) === filter);
    const recentLoans = filteredLoans.slice(0, 3);
    const isLoading = dashboardLoading || loansLoading;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Hello, {profile?.display_name || 'there'}!</Text>
                        <Text style={styles.subtitle}>Here's your loan overview</Text>
                    </View>
                    <Button mode="text" onPress={handleSignOut} compact>
                        Sign Out
                    </Button>
                </View>

                {/* Disclaimer */}
                <View style={styles.disclaimer}>
                    <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
                </View>

                {/* Summary Cards - Clickable to filter */}
                <View style={styles.summaryRow}>
                    <SummaryCard
                        role="lent"
                        label="I Lent"
                        amount={aggregates?.total_lent_outstanding || 0}
                        count={aggregates?.count_lent || 0}
                        onPress={() => setFilter(filter === 'lent' ? 'all' : 'lent')}
                        isActive={filter === 'lent'}
                    />
                    <View style={styles.gap} />
                    <SummaryCard
                        role="borrowed"
                        label="I Borrowed"
                        amount={aggregates?.total_borrowed_outstanding || 0}
                        count={aggregates?.count_borrowed || 0}
                        onPress={() => setFilter(filter === 'borrowed' ? 'all' : 'borrowed')}
                        isActive={filter === 'borrowed'}
                    />
                </View>

                {/* Observer Card */}
                <View style={styles.observerRow}>
                    <SummaryCard
                        role="observer"
                        label="Observing"
                        count={aggregates?.count_observer || 0}
                        onPress={() => setFilter(filter === 'observer' ? 'all' : 'observer')}
                        isActive={filter === 'observer'}
                    />
                </View>

                {/* Recent Loans */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>
                            {filter === 'all' ? 'Recent Loans' :
                                filter === 'lent' ? 'Loans I Lent' :
                                    filter === 'borrowed' ? 'Loans I Borrowed' : "Loans I'm Observing"}
                        </Text>
                        {loans.size > 0 && (
                            <Button
                                mode="text"
                                onPress={() => router.push('/(tabs)/loans')}
                                compact
                            >
                                See all
                            </Button>
                        )}
                    </View>

                    {recentLoans.length === 0 ? (
                        <EmptyState
                            title="No loans yet"
                            message="Create your first loan to start tracking repayments with clarity."
                            actionLabel="Create Loan"
                            onAction={handleCreateLoan}
                        />
                    ) : (
                        recentLoans.map((loan) => (
                            <LoanCard
                                key={loan.id}
                                id={loan.id}
                                counterpartyName={loan.display_name || loan.notes || 'Unnamed'}
                                role={getUserRole(loan.id)}
                                amount={loan.principal_initial}
                                currency={loan.currency}
                                status={loan.status}
                                onPress={() => handleLoanPress(loan.id)}
                            />
                        ))
                    )}
                </View>
            </ScrollView>

            {/* FAB */}
            <FAB
                icon="plus"
                style={styles.fab}
                onPress={handleCreateLoan}
                label="New Loan"
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: SIZES.SPACING_LG,
        paddingBottom: 100,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_LG,
    },
    greeting: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    name: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '700',
        color: '#111827',
    },
    subtitle: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: 4,
    },
    disclaimer: {
        backgroundColor: '#FEF3C7',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
        marginBottom: SIZES.SPACING_LG,
    },
    disclaimerText: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#92400E',
        lineHeight: 18,
    },
    summaryRow: {
        flexDirection: 'row',
        marginBottom: SIZES.SPACING_XL,
    },
    observerRow: {
        marginBottom: SIZES.SPACING_XL,
    },
    gap: {
        width: SIZES.SPACING_MD,
    },
    section: {
        marginBottom: SIZES.SPACING_LG,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_MD,
    },
    sectionTitle: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
    },
    fab: {
        position: 'absolute',
        right: SIZES.SPACING_LG,
        bottom: SIZES.SPACING_LG,
        backgroundColor: '#6366F1',
    },
});
