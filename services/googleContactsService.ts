/**
 * Google Contacts Service - Expo Compatible Version
 * Uses Expo Auth Session + Google People API
 */

import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

const TOKEN_KEY = 'google_access_token';

// Types
export interface GoogleContact {
    resourceName: string;
    etag: string;
    displayName: string;
    names?: Array<{
        displayName: string;
        givenName?: string;
        familyName?: string;
    }>;
    emailAddresses?: Array<{
        value: string;
        type?: string;
    }>;
    phoneNumbers?: Array<{
        value: string;
        type?: string;
    }>;
    photos?: Array<{
        url: string;
    }>;
}

export interface SimplifiedContact {
    id: string;
    name: string;
    email: string;
    phone?: string;
    photoUrl?: string;
    source: 'google' | 'manual';
}

class GoogleContactsService {
    private baseUrl = 'https://people.googleapis.com/v1';
    private accessToken: string | null = null;

    /**
     * Get stored access token
     */
    async getAccessToken(): Promise<string | null> {
        if (this.accessToken) return this.accessToken;

        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (stored) {
            this.accessToken = stored;
            return stored;
        }
        return null;
    }

    /**
     * Set access token
     */
    async setAccessToken(token: string) {
        this.accessToken = token;
        await AsyncStorage.setItem(TOKEN_KEY, token);
    }

    /**
     * Clear access token
     */
    async clearAccessToken() {
        this.accessToken = null;
        await AsyncStorage.removeItem(TOKEN_KEY);
    }

    /**
     * Fetch all contacts from Google (unlimited, auto-paginated)
     */
    async fetchContacts(pageSize: number = 2000): Promise<SimplifiedContact[]> {
        const token = await this.getAccessToken();
        if (!token) {
            throw new Error('No access token available. Please authenticate first.');
        }

        try {
            let allContacts: SimplifiedContact[] = [];
            let pageToken: string | undefined;

            // Fetch all pages (no limit!)
            do {
                const url = `${this.baseUrl}/people/me/connections?` +
                    `personFields=names,emailAddresses,phoneNumbers,photos&` +
                    `pageSize=${pageSize}&` +
                    `sortOrder=LAST_MODIFIED_DESCENDING` +
                    (pageToken ? `&pageToken=${pageToken}` : '');

                const response = await fetch(url, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) {
                    if (response.status === 401) {
                        await this.clearAccessToken();
                        throw new Error('Authentication expired. Please sign in again.');
                    }
                    throw new Error(`Failed to fetch contacts: ${response.status}`);
                }

                const data = await response.json();
                const contacts = this.parseContacts(data.connections || []);
                allContacts = [...allContacts, ...contacts];

                pageToken = data.nextPageToken;

                console.log(`Fetched ${contacts.length} contacts, total: ${allContacts.length}`);
            } while (pageToken);

            // Fetch other contacts (frequently emailed)
            let otherPageToken: string | undefined;
            do {
                const url = `${this.baseUrl}/otherContacts?` +
                    `readMask=names,emailAddresses,phoneNumbers,photos&` +
                    `pageSize=1000` +
                    (otherPageToken ? `&pageToken=${otherPageToken}` : '');

                const response = await fetch(url, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    const data = await response.json();
                    const otherContactsList = this.parseContacts(data.otherContacts || []);
                    // Filter duplicates based on email
                    const newContacts = otherContactsList.filter(nc => !allContacts.some(ac => ac.email === nc.email));
                    allContacts = [...allContacts, ...newContacts];
                    otherPageToken = data.nextPageToken;
                } else {
                    break;
                }
            } while (otherPageToken);

            console.log(`✅ Total contacts fetched (Connections + Other): ${allContacts.length}`);
            return allContacts;
        } catch (error) {
            console.error('Error fetching contacts:', error);
            throw error;
        }
    }

    /**
     * Search contacts by query
     */
    async searchContacts(query: string): Promise<SimplifiedContact[]> {
        const token = await this.getAccessToken();
        if (!token) {
            return [];
        }

        try {
            const response = await fetch(
                `${this.baseUrl}/people:searchContacts?` +
                `query=${encodeURIComponent(query)}&` +
                `readMask=names,emailAddresses,phoneNumbers,photos&` +
                `pageSize=20`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (!response.ok) {
                console.error('Search failed:', response.status);
                return [];
            }

            const data = await response.json();
            return this.parseContacts(data.results?.map((r: any) => r.person) || []);
        } catch (error) {
            console.error('Error searching contacts:', error);
            return [];
        }
    }

    /**
     * Parse raw Google contacts into simplified format
     */
    private parseContacts(contacts: GoogleContact[]): SimplifiedContact[] {
        return contacts.map(contact => {
            const name = contact.names?.[0]?.displayName || contact.displayName || 'Unknown';
            const email = contact.emailAddresses?.[0]?.value || '';
            const phone = contact.phoneNumbers?.[0]?.value;
            const photoUrl = contact.photos?.[0]?.url;

            return {
                id: contact.resourceName,
                name,
                email,
                phone,
                photoUrl,
                source: 'google' as const,
            };
        }).filter(contact =>
            // strict filter: must have a valid name AND an email address
            contact.name && contact.name !== 'Unknown' && !!contact.email && contact.email !== ''
        );
    }

    /**
     * Check if we have a valid token
     */
    async hasValidToken(): Promise<boolean> {
        const token = await this.getAccessToken();
        return !!token;
    }
}

export const googleContactsService = new GoogleContactsService();

/**
 * Hook to use Google Auth with Contacts scope
 */
export function useGoogleAuth() {
    const [request, response, promptAsync] = Google.useAuthRequest({
        webClientId: '93578398324-rqtf2ocdi7q4j2s7oulhsjnjorablakr.apps.googleusercontent.com',
        iosClientId: '93578398324-gadmpm031lsbo91m0hb8a34t1at2ptrh.apps.googleusercontent.com',
        scopes: [
            'profile',
            'email',
            'https://www.googleapis.com/auth/contacts.readonly',
            'https://www.googleapis.com/auth/contacts.other.readonly'
        ],
    });

    return { request, response, promptAsync };
}
