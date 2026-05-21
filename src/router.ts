import { Email, RouteRule, RoutingDestination } from './types';

export class RouterService {
  private rules: RouteRule[] = [];

  constructor() {
    this.loadDefaultRules();
  }

  private loadDefaultRules() {
    this.rules = [
      {
        id: '1',
        pattern: '*@google.com',
        destination: 'engineering',
        priority: 10,
      },
      {
        id: '2',
        pattern: 'sales@*',
        destination: 'sales',
        priority: 8,
      },
      {
        id: '3',
        pattern: '*@billing.company.com',
        destination: 'billing',
        priority: 9,
      },
      {
        id: '4',
        pattern: 'support@*',
        destination: 'support',
        priority: 7,
      },
      {
        id: '5',
        pattern: '*',
        destination: 'default_inbox',
        priority: 1,
      },
    ];
    this.sortRules();
  }

  private sortRules() {
    // Sort descending by priority so higher priority rules are evaluated first
    this.rules.sort((a, b) => b.priority - a.priority);
  }

  public getRules(): RouteRule[] {
    return this.rules;
  }

  public addRule(rule: Omit<RouteRule, 'id'>): RouteRule {
    const newRule: RouteRule = {
      ...rule,
      id: Math.random().toString(36).substring(7),
    };
    this.rules.push(newRule);
    this.sortRules();
    return newRule;
  }

  public deleteRule(id: string): boolean {
    const initialLength = this.rules.length;
    this.rules = this.rules.filter(rule => rule.id !== id);
    return this.rules.length < initialLength;
  }

  public route(email: Email): RoutingDestination {
    // We check matches against both sender and recipient in case patterns apply to either
    for (const rule of this.rules) {
      if (
        this.matchPattern(email.sender, rule.pattern) ||
        this.matchPattern(email.recipient, rule.pattern)
      ) {
        return rule.destination;
      }
    }
    return 'default_inbox';
  }

  private matchPattern(value: string, pattern: string): boolean {
    // Escape standard regex characters except wildcards '*'
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    // Replace wildcards '*' with regex .*
    const globRegex = '^' + escaped.replace(/\*/g, '.*') + '$';
    const regex = new RegExp(globRegex, 'i');
    return regex.test(value);
  }
}

export const routerService = new RouterService();
