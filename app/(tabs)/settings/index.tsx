import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Button, Card, List, Switch, Divider, Avatar, TextInput, Dialog, Portal, RadioButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { useLoansStore } from '@/stores/loansStore';
import { useLedgerStore } from '@/stores/ledgerStore';
import { loansToCSV, downloadCSV } from '@/utils/export/csv';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { SIZES } from '@/constants/sizes';
import { APP_VERSION, DISCLAIMER, CURRENCIES, DATE_FORMATS } from '@/constants/config';

export default function SettingsScreen() {
    const router = useRouter();
    const { profile, user, signOut, updateProfile } = useAuthStore();
    const { isDarkMode, toggleTheme } = useThemeStore();
    const { loans } = useLoansStore();
    const { transactionsByLoan } = useLedgerStore();

    const [editDialogVisible, setEditDialogVisible] = useState(false);
    const [editName, setEditName] = useState(profile?.display_name || '');
    const [signOutLoading, setSignOutLoading] = useState(false);

    // Preferences dialogs
    const [currencyDialogVisible, setCurrencyDialogVisible] = useState(false);
    const [dateFormatDialogVisible, setDateFormatDialogVisible] = useState(false);
    const [selectedCurrency, setSelectedCurrency] = useState(profile?.default_currency || 'INR');
    const [selectedDateFormat, setSelectedDateFormat] = useState(profile?.date_format || 'DD/MM/YYYY');

    const handleUpdateProfile = async () => {
        if (editName.trim()) {
            try {
                await updateProfile({ display_name: editName.trim() });
                setEditDialogVisible(false);
                if (typeof window !== 'undefined') {
                    window.alert('Profile updated successfully!');
                }
            } catch (error) {
                console.error('Update profile error:', error);
            }
        }
    };

    const handleSignOut = async () => {
        if (typeof window !== 'undefined') {
            const confirm = window.confirm('Are you sure you want to sign out?');
            if (!confirm) return;
        }

        setSignOutLoading(true);
        try {
            await signOut();
            router.replace('/(auth)/login');
        } catch (error) {
            console.error('Sign out error:', error);
        } finally {
            setSignOutLoading(false);
        }
    };

    const handleExportData = () => {
        try {
            // Convert loans Map to array
            const loansArray = Array.from(loans.values());

            if (loansArray.length === 0) {
                if (typeof window !== 'undefined') {
                    window.alert('No loans to export. Create some loans first!');
                }
                return;
            }

            // Attach transactions to each loan for complete export
            const loansWithTransactions = loansArray.map(loan => ({
                ...loan,
                transactions: Array.from(transactionsByLoan.get(loan.id)?.values() || [])
            }));

            const csv = loansToCSV({
                loans: loansWithTransactions,
                currentUserProfile: profile
            });
            const filename = `loantracker_complete_backup_${new Date().toISOString().split('T')[0]}.csv`;
            downloadCSV(csv, filename);

            if (typeof window !== 'undefined') {
                const totalTransactions = loansWithTransactions.reduce((sum, loan) =>
                    sum + (loan.transactions?.length || 0), 0
                );
                window.alert(`✅ Complete backup exported!\n\n${loansArray.length} loans\n${totalTransactions} transactions\n\nFile: ${filename}`);
            }
        } catch (error) {
            console.error('Export error:', error);
            if (typeof window !== 'undefined') {
                window.alert('Failed to export data');
            }
        }
    };

    const handleSaveCurrency = async () => {
        try {
            await updateProfile({ default_currency: selectedCurrency });
            setCurrencyDialogVisible(false);
            if (typeof window !== 'undefined') {
                window.alert('Currency preference saved!');
            }
        } catch (error) {
            console.error('Save currency error:', error);
        }
    };

    const handleSaveDateFormat = async () => {
        try {
            await updateProfile({ date_format: selectedDateFormat });
            setDateFormatDialogVisible(false);
            if (typeof window !== 'undefined') {
                window.alert('Date format preference saved!');
            }
        } catch (error) {
            console.error('Save date format error:', error);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Breadcrumb Navigation */}
            <Breadcrumb
                items={[
                    { label: 'Settings' },
                ]}
            />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
                {/* Header */}
                <Text style={styles.header}>Settings</Text>

                {/* Profile Card */}
                <Card style={styles.profileCard}>
                    <Card.Content style={styles.profileContent}>
                        {profile?.avatar_url ? (
                            <Avatar.Image
                                size={64}
                                source={{ uri: profile.avatar_url }}
                            />
                        ) : (
                            <Avatar.Text
                                size={64}
                                label={profile?.display_name?.charAt(0) || 'U'}
                            />
                        )}
                        <View style={styles.profileInfo}>
                            <Text style={styles.profileName}>{profile?.display_name || 'User'}</Text>
                            <Text style={styles.profileEmail}>{user?.email || ''}</Text>
                        </View>
                        <Button
                            mode="outlined"
                            compact
                            onPress={() => {
                                setEditName(profile?.display_name || '');
                                setEditDialogVisible(true);
                            }}
                        >
                            Edit
                        </Button>
                    </Card.Content>
                </Card>

                {/* Preferences */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>Preferences</Text>
                        <Divider style={styles.divider} />

                        <List.Item
                            title="Default Currency"
                            description="Currency for new loans"
                            left={props => <List.Icon {...props} icon="currency-inr" />}
                            right={() => (
                                <View style={styles.valueContainer}>
                                    <Text style={styles.valueText}>{profile?.default_currency || 'INR'}</Text>
                                    <List.Icon icon="chevron-right" />
                                </View>
                            )}
                            onPress={() => {
                                setSelectedCurrency(profile?.default_currency || 'INR');
                                setCurrencyDialogVisible(true);
                            }}
                        />

                        <List.Item
                            title="Date Format"
                            description="How dates are displayed"
                            left={props => <List.Icon {...props} icon="calendar" />}
                            right={() => (
                                <View style={styles.valueContainer}>
                                    <Text style={styles.valueText}>{profile?.date_format || 'DD/MM/YYYY'}</Text>
                                    <List.Icon icon="chevron-right" />
                                </View>
                            )}
                            onPress={() => {
                                setSelectedDateFormat(profile?.date_format || 'DD/MM/YYYY');
                                setDateFormatDialogVisible(true);
                            }}
                        />

                        <List.Item
                            title="Dark Mode"
                            description="Coming soon"
                            left={props => <List.Icon {...props} icon="theme-light-dark" />}
                            right={() => (
                                <Switch
                                    value={false}
                                    onValueChange={() => { }}
                                    disabled
                                />
                            )}
                        />
                    </Card.Content>
                </Card>

                {/* Invitations */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>Collaboration</Text>
                        <Divider style={styles.divider} />

                        <List.Item
                            title="Pending Invitations"
                            description="View and accept loan invitations"
                            left={props => <List.Icon {...props} icon="email-outline" />}
                            onPress={() => router.push('/invitations')}
                            right={props => <List.Icon {...props} icon="chevron-right" />}
                        />
                    </Card.Content>
                </Card>

                {/* Data Management */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>Data Management</Text>
                        <Divider style={styles.divider} />

                        <List.Item
                            title="Export Data"
                            description="Download your loans and transactions"
                            left={props => <List.Icon {...props} icon="download" />}
                            onPress={handleExportData}
                            right={props => <List.Icon {...props} icon="chevron-right" />}
                        />
                    </Card.Content>
                </Card>

                {/* About */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>About</Text>
                        <Divider style={styles.divider} />

                        <List.Item
                            title="App Version"
                            description={APP_VERSION || '2.0.0'}
                            left={props => <List.Icon {...props} icon="information" />}
                        />

                        <List.Item
                            title="Privacy Policy"
                            left={props => <List.Icon {...props} icon="shield-account" />}
                            onPress={() => router.push('/privacy-policy')}
                            right={props => <List.Icon {...props} icon="chevron-right" />}
                        />

                        <List.Item
                            title="Terms of Service"
                            left={props => <List.Icon {...props} icon="file-document" />}
                            onPress={() => router.push('/terms-of-service')}
                            right={props => <List.Icon {...props} icon="chevron-right" />}
                        />
                    </Card.Content>
                </Card>

                {/* Disclaimer */}
                <View style={styles.disclaimer}>
                    <Text style={styles.disclaimerTitle}>⚠️ Disclaimer</Text>
                    <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
                </View>

                {/* Sign Out */}
                <Button
                    mode="outlined"
                    onPress={handleSignOut}
                    loading={signOutLoading}
                    style={styles.signOutButton}
                    textColor="#EF4444"
                >
                    Sign Out
                </Button>

                {/* Spacer */}
                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Edit Profile Dialog */}
            <Portal>
                <Dialog visible={editDialogVisible} onDismiss={() => setEditDialogVisible(false)}>
                    <Dialog.Title>Edit Profile</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            label="Display Name"
                            value={editName}
                            onChangeText={setEditName}
                            mode="outlined"
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setEditDialogVisible(false)}>Cancel</Button>
                        <Button onPress={handleUpdateProfile}>Save</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            {/* Currency Selection Dialog */}
            <Portal>
                <Dialog visible={currencyDialogVisible} onDismiss={() => setCurrencyDialogVisible(false)}>
                    <Dialog.Title>Select Currency</Dialog.Title>
                    <Dialog.Content>
                        <RadioButton.Group onValueChange={setSelectedCurrency} value={selectedCurrency}>
                            {CURRENCIES.map((currency) => (
                                <RadioButton.Item
                                    key={currency.code}
                                    label={`${currency.symbol} ${currency.code} - ${currency.name}`}
                                    value={currency.code}
                                />
                            ))}
                        </RadioButton.Group>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setCurrencyDialogVisible(false)}>Cancel</Button>
                        <Button onPress={handleSaveCurrency}>Save</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            {/* Date Format Selection Dialog */}
            <Portal>
                <Dialog visible={dateFormatDialogVisible} onDismiss={() => setDateFormatDialogVisible(false)}>
                    <Dialog.Title>Select Date Format</Dialog.Title>
                    <Dialog.Content>
                        <RadioButton.Group onValueChange={setSelectedDateFormat} value={selectedDateFormat}>
                            {DATE_FORMATS.map((format) => (
                                <RadioButton.Item
                                    key={format.value}
                                    label={format.label}
                                    value={format.value}
                                />
                            ))}
                        </RadioButton.Group>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setDateFormatDialogVisible(false)}>Cancel</Button>
                        <Button onPress={handleSaveDateFormat}>Save</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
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
    },
    header: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '700',
        color: '#111827',
        marginBottom: SIZES.SPACING_LG,
    },
    profileCard: {
        marginBottom: SIZES.SPACING_LG,
        borderRadius: 12,
    },
    profileContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileInfo: {
        flex: 1,
        marginLeft: SIZES.SPACING_MD,
    },
    profileName: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
    },
    profileEmail: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginTop: 2,
    },
    card: {
        marginBottom: SIZES.SPACING_MD,
        borderRadius: 12,
    },
    sectionTitle: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
    },
    divider: {
        marginVertical: SIZES.SPACING_SM,
    },
    valueText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        alignSelf: 'center',
    },
    disclaimer: {
        backgroundColor: '#FEF3C7',
        padding: SIZES.SPACING_MD,
        borderRadius: 8,
        marginTop: SIZES.SPACING_MD,
        marginBottom: SIZES.SPACING_LG,
    },
    disclaimerTitle: {
        fontSize: SIZES.FONT_SIZE_SM,
        fontWeight: '600',
        color: '#92400E',
        marginBottom: SIZES.SPACING_XS,
    },
    disclaimerText: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#92400E',
        lineHeight: 18,
    },
    signOutButton: {
        borderColor: '#EF4444',
    },
    valueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});

