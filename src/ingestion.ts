import { Router, Request, Response } from 'express';
import { emailQueue } from './queue';
import { Email } from './types';

const router = Router();

// Endpoint for single email ingestion
router.post('/ingest', (req: Request, res: Response) => {
  const { sender, recipient, subject, body } = req.body;

  if (!sender || !recipient || !subject || !body) {
    return res.status(400).json({
      error: 'Missing required fields: sender, recipient, subject, and body must be provided.',
    });
  }

  const newEmail: Email = {
    id: `msg_${Math.random().toString(36).substring(7)}`,
    sender,
    recipient,
    subject,
    body,
    receivedAt: new Date(),
  };

  const job = emailQueue.enqueue(newEmail);

  return res.status(202).json({
    message: 'Email successfully received and queued.',
    job,
  });
});

// Endpoint to enqueue a batch of mock emails for testing/demos
router.post('/ingest/mock-batch', (req: Request, res: Response) => {
  const mockEmails: Omit<Email, 'id' | 'receivedAt'>[] = [
    {
      sender: 'engineer@google.com',
      recipient: 'inbox@company.com',
      subject: 'Kubernetes deployment review',
      body: 'Hi, please look at the latest Helm chart deployment changes.',
    },
    {
      sender: 'billing@billing.company.com',
      recipient: 'finance@company.com',
      subject: 'Invoice #5021 Pending Payment',
      body: 'Hello, your monthly subscription renewal of $299 is due.',
    },
    {
      sender: 'customer@yahoo.com',
      recipient: 'support@company.com',
      subject: 'Cannot login to account',
      body: 'I am getting a 403 Forbidden error whenever I try to sign in.',
    },
    {
      sender: 'anonymous@spam.com',
      recipient: 'marketing@company.com',
      subject: 'Cheap Rolex Watches!',
      body: 'Buy now and get 50% off of premium designer wrist watches!',
    },
    {
      sender: 'fail-test@google.com',
      recipient: 'test@company.com',
      subject: 'Urgent [FAIL] job demonstration',
      body: 'This email is engineered to fail ingestion to show queue retry and failure logging.',
    },
  ];

  const queuedJobs = mockEmails.map(mock => {
    const email: Email = {
      id: `msg_${Math.random().toString(36).substring(7)}`,
      ...mock,
      receivedAt: new Date(),
    };
    return emailQueue.enqueue(email);
  });

  return res.status(202).json({
    message: `Batch of ${queuedJobs.length} mock emails enqueued successfully.`,
    jobs: queuedJobs,
  });
});

// Get all jobs in queue
router.get('/jobs', (req: Request, res: Response) => {
  return res.json(emailQueue.getJobs());
});

// Clear queue database
router.post('/jobs/clear', (req: Request, res: Response) => {
  emailQueue.clear();
  return res.json({ message: 'Queue database cleared.' });
});

export const ingestionRouter = router;
