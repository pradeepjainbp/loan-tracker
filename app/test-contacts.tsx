import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ContactAutocomplete } from '@/components/contacts/ContactAutocomplete';
import { useContactsStore } from '@/stores/contactsStore';
import { googleContactsService, useGoogleAuth, type SimplifiedContact } from '@/services/googleContactsService';

export default function ContactsTestScreen() {
    const [name, setName] = useState('');
    const [selectedContact, setSelectedContact] = useState<SimplifiedContact | null>(null);
    const { fetchContacts, contacts, loading, error } = useContactsStore();
    const { request, response, promptAsync } = useGoogleAuth();

    // Handle OAuth response
    useEffect(() => {
        if (response?.type === 'success') {
            const { authentication } = response;
            if (authentication?.accessToken) {
                console.log('✅ Got access token!');
                googleContactsService.setAccessToken(authentication.accessToken);
                fetchContacts(true);
            }
        }
    }, [response]);

    const handleRequestPermission = async () => {
        const result = await promptAsync();
        console.log('OAuth result:', result);
    };

    const handleSelectContact = (contact: SimplifiedContact) => {
        setSelectedContact(contact);
        setName(contact.name);
        console.log('Selected contact:', contact);
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <Text style={styles.title}>🧪 Google Contacts Test</Text>

                {/* Permission Button */}
                <Button
                    mode="contained"
                    onPress={handleRequestPermission}
                    style={styles.button}
                    loading={loading}
                >
                    Request Contacts Permission
                </Button>

                {/* Sync Button */}
                <Button
                    mode="outlined"
                    onPress={() => fetchContacts(true)}
                    style={styles.button}
                    loading={loading}
                >
                    Sync Contacts ({contacts.length} cached)
                </Button>

                {/* Error Display */}
                {error && (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>❌ {error}</Text>
                    </View>
                )}

                {/* Autocomplete Test */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Test Autocomplete:</Text>
                    <ContactAutocomplete
                        label="Search Contacts"
                        value={name}
                        onChangeText={setName}
                        onSelect={handleSelectContact}
                        placeholder="Start typing a name..."
                    />
                </View>

                {/* Debug Info - Moved to top to avoid blocking suggestions */}
                <View style={styles.debugBox}>
                    <Text style={styles.debugTitle}>Status:</Text>
                    <Text style={styles.debugText}>📊 {contacts.length} contacts • {loading ? '⏳ Loading...' : '✅ Ready'}</Text>
                </View>

                {/* Selected Contact Display */}
                {selectedContact && (
                    <View style={styles.selectedBox}>
                        <Text style={styles.selectedTitle}>✅ Selected Contact:</Text>
                        <Text style={styles.selectedText}>Name: {selectedContact.name}</Text>
                        <Text style={styles.selectedText}>Email: {selectedContact.email}</Text>
                        {selectedContact.phone && (
                            <Text style={styles.selectedText}>Phone: {selectedContact.phone}</Text>
                        )}
                        <Text style={styles.selectedText}>Source: {selectedContact.source}</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    scroll: {
        flex: 1,
    },
    content: {
        padding: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 24,
        textAlign: 'center',
    },
    button: {
        marginBottom: 12,
    },
    errorBox: {
        backgroundColor: '#FEE2E2',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
    },
    errorText: {
        color: '#DC2626',
        fontSize: 14,
    },
    section: {
        marginTop: 24,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    selectedBox: {
        backgroundColor: '#D1FAE5',
        padding: 16,
        borderRadius: 8,
        marginTop: 16,
        borderWidth: 2,
        borderColor: '#10B981',
    },
    selectedTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#047857',
        marginBottom: 8,
    },
    selectedText: {
        fontSize: 14,
        color: '#065F46',
        marginBottom: 4,
    },
    debugBox: {
        backgroundColor: '#E5E7EB',
        padding: 12,
        borderRadius: 8,
        marginTop: 24,
    },
    debugTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    debugText: {
        fontSize: 12,
        color: '#4B5563',
        marginBottom: 4,
    },
});
