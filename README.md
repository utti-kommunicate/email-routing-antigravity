# Antigravity Email Routing Service with Google OAuth 2.0

A basic, modular email routing architecture built using **Node.js**, **TypeScript**, and **Express**. It includes an OAuth 2.0 flow for Google Mail ingestion, an asynchronous queue pipeline with automated retries, domain-based routing matching, and an interactive, glassmorphic monitoring dashboard.

---

## 🏗️ Architecture Design

```mermaid
graph TD
    A[Inbound Webhook / API] -->|POST /api/ingest| B(Ingestion Engine)
    C[OAuth Controller] -->|Callback / Auth Code| D[(Token Storage)]
    B -->|Enqueue Job| E(In-Memory Queue)
    E -->|Worker Pulls| F(Worker Processor)
    F -->|Fetches Rules| G(Routing Engine)
    G -->|Domain Pattern Match| H(Routed Handlers / Destinations)
    H -->|Log Result| I[(History Log)]
```

- **Ingestion Controller (`src/ingestion.ts`)**: Serves endpoint APIs to ingest inbound email webhook events.
- **OAuth Service (`src/oauth.ts`)**: Integrates Google OAuth (using the official `google-auth-library`) with a visual local Mock OAuth bypass screen for rapid testing without cloud credentials.
- **Queue Service (`src/queue.ts`)**: Manages processing states (`pending`, `processing`, `completed`, `failed`) and attempts auto-retries for transient network errors.
- **Rules Router (`src/router.ts`)**: Decouples routing definitions from the worker, allowing priority-based glob matching (e.g. `*@google.com`, `billing@*`, `*`) against senders or recipients.
- **Console Dashboard (`public/`)**: A dark-themed web interface offering real-time queue summaries, rule creations, and visual webhook sandbox tests.

---

## ⚡ Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/)

### 2. Installation
Clone the repository, navigate into the directory, and install dependencies:
```bash
git clone https://github.com/utti-kommunicate/email-routing-antigravity.git
cd email-routing-antigravity
npm install
```

### 3. Run the Development Server
Build and start the application in development mode:
```bash
npm run build
npm run dev
```
The server will start listening on **[http://localhost:3050](http://localhost:3050)**.

---

## 🧪 Simulation & Testing Guide

Once you open the web panel, you can run these verification workflows:

### A. Simulated OAuth Consent
1. Set the authentication dropdown in the header to **Mock OAuth (Dev Mode)**.
2. Click **Connect Account**.
3. Accept access permissions on the simulated Google Consent screen to obtain developer mock tokens.

### B. Route Rules Evaluation
1. Click **⚡ Ingest Mock Email Batch** to trigger 5 distinct email ingestion webhooks.
2. Observe the **Queue Processor** column. The jobs will transition from `pending` (yellow) ➔ `processing` (blue) ➔ `completed` (green) / `failed` (red).
3. The default rules route:
   - Senders from `*@google.com` ➔ **engineering**
   - Senders from `sales@*` ➔ **sales**
   - Senders from `*@billing.company.com` ➔ **billing**
   - Unmatched senders ➔ **default_inbox**

### C. Retry & Error Logs
- In the **Ingestion Sandbox**, submit a webhook with `[fail]` in the Subject line.
- The worker queue will attempt processing, catch the error, and automatically retry up to **3 attempts** before flagging the job as `failed`.

---

## 🔌 Webhook API Endpoint

### Ingest Email Event
- **Endpoint**: `POST /api/ingest`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "sender": "customer@company.com",
    "recipient": "support@ourdomain.com",
    "subject": "Payment issue",
    "body": "My card was charged twice for the renewal invoice."
  }
  ```
- **Response**: `202 Accepted`
  ```json
  {
    "message": "Email successfully received and queued.",
    "job": {
      "id": "job_a7b8c9",
      "email": { ... },
      "status": "pending",
      "attempts": 0,
      "maxAttempts": 3
    }
  }
  ```

---

## ⚙️ Switching to Production Google OAuth

To authenticate against a real Google Cloud Console OAuth 2.0 app:

1. Create a `.env` file in the root directory:
   ```env
   PORT=3050
   GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   GOOGLE_REDIRECT_URI="http://localhost:3050/api/oauth/callback"
   ```
2. Open the dashboard and switch the header dropdown to **Real Google OAuth**.
3. Click **Connect Account** to execute the live Google authentication consent flow.
