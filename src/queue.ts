import { Email, QueueJob, RoutingDestination } from './types';
import { routerService } from './router';

export class EmailQueue {
  private jobs: QueueJob[] = [];
  private processingInterval: NodeJS.Timeout | null = null;
  private isProcessing = false;
  private delayMs = 1500; // Simulated process delay (for visual dashboard effect)

  constructor() {}

  public enqueue(email: Email): QueueJob {
    const job: QueueJob = {
      id: `job_${Math.random().toString(36).substring(7)}`,
      email,
      status: 'pending',
      attempts: 0,
      maxAttempts: 3,
    };
    this.jobs.push(job);
    return job;
  }

  public getJobs(): QueueJob[] {
    return this.jobs;
  }

  public getJob(id: string): QueueJob | undefined {
    return this.jobs.find(j => j.id === id);
  }

  public clear() {
    this.jobs = [];
  }

  public startWorker(delayMs: number = 1500) {
    this.delayMs = delayMs;
    if (this.processingInterval) return;

    this.processingInterval = setInterval(async () => {
      if (this.isProcessing) return;

      const nextJob = this.jobs.find(j => j.status === 'pending');
      if (!nextJob) return;

      this.isProcessing = true;
      try {
        await this.processJob(nextJob);
      } catch (err) {
        console.error('Error processing job:', err);
      } finally {
        this.isProcessing = false;
      }
    }, 500); // Check for jobs every 500ms
  }

  public stopWorker() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
  }

  private async processJob(job: QueueJob) {
    job.status = 'processing';
    job.attempts++;

    try {
      // Simulate network / API latency during processing
      await new Promise(resolve => setTimeout(resolve, this.delayMs));

      // In real scenarios, here we would verify authentication if required:
      // if (!oauthService.isAuthenticated()) throw new Error('OAuth token expired');

      // Execute routing
      const destination = routerService.route(job.email);

      // Simulate a random failure for demonstration (e.g. 10% chance)
      // Except if the subject has '[fail]' or '[retry]' specifically, we can force trigger it for testing:
      if (job.email.subject.toLowerCase().includes('[fail]')) {
        throw new Error('Ingestion pipeline failed (simulated)');
      }

      job.status = 'completed';
      job.routedDestination = destination;
      job.processedAt = new Date();
    } catch (err: any) {
      job.error = err.message || 'Unknown processing error';
      if (job.attempts < job.maxAttempts) {
        job.status = 'pending'; // Queue back for retry
      } else {
        job.status = 'failed';
        job.processedAt = new Date();
      }
    }
  }
}

export const emailQueue = new EmailQueue();
