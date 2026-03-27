import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Button, Card, Chip, IconButton, Divider } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { invitationService } from '@/services/invitationService';
import { formatCurrency } from '@/utils/formatting/currency';
import { formatRelative } from '@/utils/formatting/date';
import { SIZES } from '@/constants/sizes';
import type { LoanParty, Loan } from '@/types/domain';

interface InvitationWithLoan extends LoanParty {
    loan?: Loan;
}

export default function PendingInvitationsScreen() {
    const router = useRouter();
    const [invitations, setInvitations] = useState<InvitationWithLoan[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchInvitations = useCallback(async () => {
        setLoading(true);
        try {
            const data = await invitationService.getPendingInvitations();
            setInvitations(data as InvitationWithLoan[]);
        } catch (error) {
            console.error('Failed to fetch invitations:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInvitations();
    }, [fetchInvitations]);

    const handleAccept = async (invitationId: string) => {
        try {
            await invitationService.claimInvitation(invitationId);
            if (typeof window !== 'undefined') {
                window.alert('Invitation accepted! You now have access to this loan.');
            }
            await fetchInvitations();
        } catch (error) {
            console.error('Failed to accept invitation:', error);
            if (typeof window !== 'undefined') {
                window.alert('Failed to accept invitation');
            }
        }
    };

    const handleDecline = async (invitationId: string) => {
        if (typeof window !== 'undefined') {
            const confirm = window.confirm('Are you sure you want to decline this invitation?');
            if (!confirm) return;
        }

        try {
            await invitationService.declineInvitation(invitationId);
            if (typeof window !== 'undefined') {
                window.alert('Invitation declined');
            }
            await fetchInvitations();
        } catch (error) {
            console.error('Failed to decline invitation:', error);
        }
    };

    const getRelationshipColor = (relationship: string) => {
        switch (relationship) {
            case 'lender': return { bg: '#DCFCE7', text: '#166534', label: 'LENDER' };
            case 'borrower': return { bg: '#FEE2E2', text: '#991B1B', label: 'BORROWER' };
            default: return { bg: '#DBEAFE', text: '#1E40AF', label: 'OBSERVER' };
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
                <Text style={styles.headerTitle}>Pending Invitations</Text>
                <View style={{ width: 48 }} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={fetchInvitations} />
                }
            >
                {invitations.length === 0 && !loading ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyIcon}>📬</Text>
                        <Text style={styles.emptyTitle}>No pending invitations</Text>
                        <Text style={styles.emptySubtext}>
                            When someone invites you to a loan, it will appear here
                        </Text>
                    </View>
                ) : (
                    invitations.map((invitation) => {
                        const relationshipInfo = getRelationshipColor(invitation.relationship);
                        const loan = invitation.loan;

                        return (
                            <Card key={invitation.id} style={styles.invitationCard}>
                                <Card.Content>
                                    <View style={styles.invitationHeader}>
                                        <Chip
                                            compact
                                            style={[styles.roleChip, { backgroundColor: relationshipInfo.bg }]}
                                            textStyle={{ color: relationshipInfo.text, fontSize: 10, fontWeight: '700' }}
                                        >
                                            {relationshipInfo.label}
                                        </Chip>
                                        <Text style={styles.inviteTime}>
                                            {formatRelative(invitation.created_at)}
                                        </Text>
                                    </View>

                                    {loan && (
                                        <View style={styles.loanInfo}>
                                            <Text style={styles.loanName}>
                                                {loan.notes || 'Unnamed Loan'}
                                            </Text>
                                            <Text style={styles.loanAmount}>
                                                {formatCurrency(loan.principal_initial, loan.currency)}
                                            </Text>
                                            <Text style={styles.loanDetails}>
                                                {loan.interest_type !== 'none'
                                                    ? `${(loan.interest_rate! * 100).toFixed(1)}% ${loan.interest_type} interest`
                                                    : 'No interest'
                                                }
                                            </Text>
                                        </View>
                                    )}

                                    <Divider style={styles.divider} />

                                    <View style={styles.permissionInfo}>
                                        <Text style={styles.permissionLabel}>
                                            You're invited as: <Text style={styles.permissionValue}>
                                                {invitation.permission === 'viewer' && '👁️ Viewer'}
                                                {invitation.permission === 'editor' && '✏️ Editor'}
                                                {invitation.permission === 'admin' && '👑 Admin'}
                                            </Text>
                                        </Text>
                                    </View>

                                    <View style={styles.actionButtons}>
                                        <Button
                                            mode="outlined"
                                            onPress={() => handleDecline(invitation.id)}
                                            style={styles.declineButton}
                                            textColor="#EF4444"
                                        >
                                            Decline
                                        </Button>
                                        <Button
                                            mode="contained"
                                            onPress={() => handleAccept(invitation.id)}
                                            style={styles.acceptButton}
                                        >
                                            Accept
                                        </Button>
                                    </View>
                                </Card.Content>
                            </Card>
                        );
                    })
                )}

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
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
    emptyState: {
        alignItems: 'center',
        paddingVertical: SIZES.SPACING_XL * 2,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: SIZES.SPACING_MD,
    },
    emptyTitle: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
        marginBottom: SIZES.SPACING_XS,
    },
    emptySubtext: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        textAlign: 'center',
    },
    invitationCard: {
        marginBottom: SIZES.SPACING_MD,
        borderRadius: 12,
    },
    invitationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_MD,
    },
    roleChip: {
        height: 22,
    },
    inviteTime: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#9CA3AF',
    },
    loanInfo: {
        marginBottom: SIZES.SPACING_MD,
    },
    loanName: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
    },
    loanAmount: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '700',
        color: '#111827',
        marginTop: 4,
    },
    loanDetails: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: 4,
    },
    divider: {
        marginVertical: SIZES.SPACING_MD,
    },
    permissionInfo: {
        marginBottom: SIZES.SPACING_MD,
    },
    permissionLabel: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    permissionValue: {
        fontWeight: '600',
        color: '#111827',
    },
    actionButtons: {
        flexDirection: 'row',
        gap: SIZES.SPACING_MD,
    },
    declineButton: {
        flex: 1,
        borderColor: '#EF4444',
    },
    acceptButton: {
        flex: 2,
        backgroundColor: '#22C55E',
    },
});
