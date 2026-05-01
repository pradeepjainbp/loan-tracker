import { useEffect, useCallback, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Searchbar, SegmentedButtons, FAB } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore, useFilteredLoans } from '@/stores/loansStore';
import { useAuthStore } from '@/stores/authStore';
import { LoanCard } from '@/components/loan/LoanCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoanCardSkeleton } from '@/components/ui/Skeleton';
import { SIZES } from '@/constants/sizes';
import type { Loan } from '@/types/domain';

export default function LoansScreen() {
    const router = useRouter();
    const { loading, fetchLoans, setFilters, filters, parties } = useLoansStore();
    const { user } = useAuthStore();
    const filteredLoans = useFilteredLoans();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchLoans();
    }, []);

    const handleRefresh = useCallback(async () => {
        await fetchLoans();
    }, [fetchLoans]);

    const handleSearch = (query: string) => {
        setSearchQuery(query);
        setFilters({ searchQuery: query });
    };

    const handleRoleFilter = (role: string) => {
        setFilters({ role: role as 'all' | 'lent' | 'borrowed' | 'observer' });
    };

    const handleLoanPress = (loanId: string) => {
        router.push(`/loan/${loanId}`);
    };

    const handleCreateLoan = () => {
        router.push('/modals/create-loan');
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

    const renderLoan = ({ item }: { item: Loan }) => (
        <LoanCard
            id={item.id}
            counterpartyName={item.notes || 'Unnamed'}
            role={getUserRole(item.id)}
            amount={item.principal_initial}
            currency={item.currency}
            status={item.status}
            onPress={() => handleLoanPress(item.id)}
        />
    );

    const renderEmpty = () => {
        if (loading) {
            return (
                <View style={styles.skeletonContainer}>
                    <LoanCardSkeleton />
                    <LoanCardSkeleton />
                    <LoanCardSkeleton />
                </View>
            );
        }

        return (
            <EmptyState
                title="No loans found"
                message={
                    filters.searchQuery
                        ? 'Try adjusting your search or filters'
                        : 'Create your first loan to start tracking'
                }
                actionLabel="Create Loan"
                onAction={handleCreateLoan}
            />
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Searchbar
                    placeholder="Search loans..."
                    value={searchQuery}
                    onChangeText={handleSearch}
                    style={styles.searchbar}
                />
                <SegmentedButtons
                    value={filters.role}
                    onValueChange={handleRoleFilter}
                    buttons={[
                        { value: 'all', label: 'All' },
                        { value: 'lent', label: 'I Lent' },
                        { value: 'borrowed', label: 'I Borrowed' },
                        { value: 'observer', label: 'I Observe' },
                    ]}
                    style={styles.segmented}
                />
            </View>

            <FlatList
                data={filteredLoans}
                renderItem={renderLoan}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={renderEmpty}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
                }
            />

            <FAB
                icon="plus"
                style={styles.fab}
                onPress={handleCreateLoan}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    header: {
        padding: SIZES.SPACING_LG,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    searchbar: {
        marginBottom: SIZES.SPACING_MD,
        backgroundColor: '#F3F4F6',
        elevation: 0,
    },
    segmented: {
        marginBottom: SIZES.SPACING_SM,
    },
    list: {
        padding: SIZES.SPACING_LG,
        paddingBottom: 100,
        flexGrow: 1,
    },
    skeletonContainer: {
        flex: 1,
    },
    fab: {
        position: 'absolute',
        right: SIZES.SPACING_LG,
        bottom: SIZES.SPACING_LG,
        backgroundColor: '#6366F1',
    },
});
