import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Button, Card, Avatar, Chip, IconButton, FAB } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoansStore } from '@/stores/loansStore';
import { invitationService } from '@/services/invitationService';
import { SIZES } from '@/constants/sizes';
import type { LoanParty } from '@/types/domain';

interface PartyWithUser extends LoanParty {
    user?: {
        id: string;
        display_name: string;
        avatar_url: string | null;
        email: string;
    };
}

export default function ShareLoanScreen() {
    const router = useRouter();
    const { loanId } = useLocalSearchParams<{ loanId: string }>();
    const { loans } = useLoansStore();

    const loan = loans.get(loanId || '');
    const [parties, setParties] = useState<PartyWithUser[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchParties = useCallback(async () => {
        if (!loanId) return;
        setLoading(true);
        try {
            const data = await invitationService.getLoanParties(loanId);
            setParties(data as PartyWithUser[]);
        } catch (error) {
            console.error('Failed to fetch parties:', error);
        } finally {
            setLoading(false);
        }
    }, [loanId]);

    useEffect(() => {
        fetchParties();
    }, [fetchParties]);

    const handleRemoveParty = async (partyId: string) => {
        if (typeof window !== 'undefined') {
            const confirm = window.confirm('Are you sure you want to remove this person?');
            if (!confirm) return;
        }

        try {
            await invitationService.removeParty(partyId);
            await fetchParties();
            if (typeof window !== 'undefined') {
                window.alert('Party removed successfully');
            }
        } catch (error) {
            console.error('Failed to remove party:', error);
            if (typeof window !== 'undefined') {
                window.alert('Failed to remove party');
            }
        }
    };

    const handleInvite = () => {
        router.push(`/modals/invite-user?loanId=${loanId}`);
    };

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

    const getRelationshipColor = (relationship: string) => {
        switch (relationship) {
            case 'lender': return { bg: '#DCFCE7', text: '#166534' };
            case 'borrower': return { bg: '#FEE2E2', text: '#991B1B' };
            default: return { bg: '#DBEAFE', text: '#1E40AF' };
        }
    };

    const getPermissionLabel = (permission: string) => {
        switch (permission) {
            case 'admin': return '👑 Admin';
            case 'editor': return '✏️ Editor';
            default: return '👁️ Viewer';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'active': return { label: 'Active', color: '#22C55E' };
            case 'pending': return { label: 'Pending', color: '#F59E0B' };
            default: return { label: 'Revoked', color: '#EF4444' };
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <IconButton
                    icon="arrow-left"
                    size={24}
                    onPress={() => router.back()}
                />
                <Text style={styles.headerTitle}>Share Loan</Text>
                <View style={{ width: 48 }} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={fetchParties} />
                }
            >
                {/* Loan Info */}
                <Card style={styles.loanCard}>
                    <Card.Content>
                        <Text style={styles.loanName}>{loan.notes || 'Unnamed Loan'}</Text>
                        <Text style={styles.loanInfo}>
                            {loan.currency} {loan.principal_initial.toLocaleString()}
                        </Text>
                    </Card.Content>
                </Card>

                {/* Parties List */}
                <Text style={styles.sectionTitle}>People with access</Text>

                {parties.map((party) => {
                    const relationshipColors = getRelationshipColor(party.relationship);
                    const status = getStatusLabel(party.status);

                    return (
                        <Card key={party.id} style={styles.partyCard}>
                            <Card.Content style={styles.partyContent}>
                                <View style={styles.partyInfo}>
                                    {party.user?.avatar_url ? (
                                        <Avatar.Image
                                            size={48}
                                            source={{ uri: party.user.avatar_url }}
                                        />
                                    ) : (
                                        <Avatar.Text
                                            size={48}
                                            label={(party.user?.display_name || party.invite_email || '?').charAt(0).toUpperCase()}
                                        />
                                    )}
                                    <View style={styles.partyDetails}>
                                        <Text style={styles.partyName}>
                                            {party.user?.display_name || party.invite_email || 'Unknown'}
                                        </Text>
                                        <View style={styles.chipRow}>
                                            <Chip
                                                compact
                                                style={[styles.roleChip, { backgroundColor: relationshipColors.bg }]}
                                                textStyle={{ color: relationshipColors.text, fontSize: 10 }}
                                            >
                                                {party.relationship.toUpperCase()}
                                            </Chip>
                                            <Text style={styles.permissionText}>
                                                {getPermissionLabel(party.permission)}
                                            </Text>
                                        </View>
                                        <View style={styles.statusRow}>
                                            <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                                            <Text style={styles.statusText}>{status.label}</Text>
                                        </View>
                                    </View>
                                </View>

                                {party.permission !== 'admin' && party.status !== 'revoked' && (
                                    <IconButton
                                        icon="close"
                                        size={20}
                                        onPress={() => handleRemoveParty(party.id)}
                                    />
                                )}
                            </Card.Content>
                        </Card>
                    );
                })}

                {parties.length === 0 && !loading && (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No one else has access to this loan</Text>
                        <Text style={styles.emptySubtext}>Invite someone to collaborate</Text>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* FAB to invite */}
            <FAB
                icon="account-plus"
                label="Invite"
                style={styles.fab}
                onPress={handleInvite}
            />
        </SafeAreaView>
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
    loanCard: {
        marginBottom: SIZES.SPACING_LG,
        backgroundColor: '#F3F4F6',
    },
    loanName: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
    },
    loanInfo: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: 4,
    },
    sectionTitle: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
        marginBottom: SIZES.SPACING_MD,
    },
    partyCard: {
        marginBottom: SIZES.SPACING_SM,
        borderRadius: 12,
    },
    partyContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    partyInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    partyDetails: {
        marginLeft: SIZES.SPACING_MD,
        flex: 1,
    },
    partyName: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '500',
        color: '#111827',
    },
    chipRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: SIZES.SPACING_SM,
    },
    roleChip: {
        height: 20,
    },
    permissionText: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#6B7280',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    statusText: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#6B7280',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: SIZES.SPACING_XL,
    },
    emptyText: {
        fontSize: SIZES.FONT_SIZE_MD,
        color: '#6B7280',
    },
    emptySubtext: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#9CA3AF',
        marginTop: 4,
    },
    fab: {
        position: 'absolute',
        right: SIZES.SPACING_LG,
        bottom: SIZES.SPACING_LG,
        backgroundColor: '#6366F1',
    },
});
