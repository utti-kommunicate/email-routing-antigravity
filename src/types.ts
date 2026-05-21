export interface Email {
  id: string;
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  receivedAt: Date;
}

export type RoutingDestination = 'support' | 'billing' | 'sales' | 'engineering' | 'default_inbox';

export interface RouteRule {
  id: string;
  pattern: string; // e.g. "*@company.com", "billing@*", or exact "user@domain.com"
  destination: RoutingDestination;
  priority: number; // Higher number means higher priority
}

export interface QueueJob {
  id: string;
  email: Email;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  attempts: number;
  maxAttempts: number;
  error?: string;
  processedAt?: Date;
  routedDestination?: RoutingDestination;
}

export interface OAuthTokenStore {
  accessToken: string | null;
  refreshToken: string | null;
  expiryDate: number | null;
  email: string | null;
  mode: 'real' | 'mock';
}
