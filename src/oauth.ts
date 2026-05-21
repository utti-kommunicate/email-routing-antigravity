import { OAuth2Client } from 'google-auth-library';
import { OAuthTokenStore } from './types';
import * as dotenv from 'dotenv';

dotenv.config();

// Load client credentials from environment or use placeholders
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/oauth/callback';

export class OAuthService {
  private oauth2Client: OAuth2Client | null = null;
  private tokenStore: OAuthTokenStore = {
    accessToken: null,
    refreshToken: null,
    expiryDate: null,
    email: null,
    mode: 'mock',
  };

  constructor() {
    this.initializeClient();
  }

  private initializeClient() {
    if (CLIENT_ID && CLIENT_SECRET) {
      this.oauth2Client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
      this.tokenStore.mode = 'real';
    } else {
      this.oauth2Client = null;
      this.tokenStore.mode = 'mock';
    }
  }

  public getMode(): 'real' | 'mock' {
    return this.tokenStore.mode;
  }

  public setMode(mode: 'real' | 'mock') {
    if (mode === 'real' && (!CLIENT_ID || !CLIENT_SECRET)) {
      throw new Error('Cannot switch to real mode: GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is missing from environment.');
    }
    this.tokenStore.mode = mode;
    if (mode === 'real') {
      this.initializeClient();
    }
  }

  public getAuthUrl(): string {
    if (this.tokenStore.mode === 'real' && this.oauth2Client) {
      return this.oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: [
          'https://www.googleapis.com/auth/gmail.readonly',
          'https://www.googleapis.com/auth/userinfo.email',
        ],
        prompt: 'consent',
      });
    } else {
      // Return a local redirect to simulate OAuth callback screen
      return 'http://localhost:3000/api/oauth/mock-consent';
    }
  }

  public async handleCallback(code: string): Promise<OAuthTokenStore> {
    if (this.tokenStore.mode === 'real' && this.oauth2Client) {
      try {
        const { tokens } = await this.oauth2Client.getToken(code);
        this.oauth2Client.setCredentials(tokens);

        // Fetch user email using token info
        const ticket = await this.oauth2Client.verifyIdToken({
          idToken: tokens.id_token || '',
          audience: CLIENT_ID,
        });
        const payload = ticket.getPayload();
        const userEmail = payload?.email || 'google-user@domain.com';

        this.tokenStore = {
          accessToken: tokens.access_token || null,
          refreshToken: tokens.refresh_token || null,
          expiryDate: tokens.expiry_date || null,
          email: userEmail,
          mode: 'real',
        };
        return this.tokenStore;
      } catch (error: any) {
        throw new Error(`Failed to exchange authorization code: ${error.message}`);
      }
    } else {
      // Mock authorization exchange
      this.tokenStore = {
        accessToken: `mock_access_token_${Math.random().toString(36).substring(7)}`,
        refreshToken: `mock_refresh_token_${Math.random().toString(36).substring(7)}`,
        expiryDate: Date.now() + 3600 * 1000, // 1 hour expiry
        email: 'developer@example.com',
        mode: 'mock',
      };
      return this.tokenStore;
    }
  }

  public isAuthenticated(): boolean {
    if (this.tokenStore.mode === 'real') {
      return (
        !!this.tokenStore.accessToken &&
        !!this.tokenStore.expiryDate &&
        this.tokenStore.expiryDate > Date.now()
      );
    } else {
      return !!this.tokenStore.accessToken;
    }
  }

  public getTokenStore(): OAuthTokenStore {
    return { ...this.tokenStore };
  }

  public clearAuth() {
    this.tokenStore = {
      accessToken: null,
      refreshToken: null,
      expiryDate: null,
      email: null,
      mode: this.tokenStore.mode,
    };
    if (this.oauth2Client) {
      this.oauth2Client.setCredentials({});
    }
  }
}

export const oauthService = new OAuthService();
