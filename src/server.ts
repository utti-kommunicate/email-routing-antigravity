import express from 'express';
import cors from 'cors';
import path from 'path';
import { oauthService } from './oauth';
import { emailQueue } from './queue';
import { routerService } from './router';
import { ingestionRouter } from './ingestion';

const app = express();
const PORT = process.env.PORT || 3050;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Start background queue processing
emailQueue.startWorker();

// OAuth Endpoints
app.get('/api/oauth/url', (req, res) => {
  res.json({ url: oauthService.getAuthUrl() });
});

// Mock Consent Landing page
app.get('/api/oauth/mock-consent', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Google Account Authentication</title>
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: #090d16; 
            color: #f8fafc; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            height: 100vh; 
            margin: 0; 
          }
          .card { 
            background: #111827; 
            padding: 3rem; 
            border-radius: 16px; 
            max-width: 450px; 
            text-align: center; 
            border: 1px solid #1f2937;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
          }
          h2 { 
            color: #38bdf8; 
            margin-top: 0; 
            font-weight: 600;
          }
          p { 
            color: #94a3b8; 
            font-size: 0.95rem; 
            line-height: 1.6; 
          }
          .btn { 
            background: #0284c7; 
            color: white; 
            border: none; 
            padding: 0.8rem 1.8rem; 
            font-size: 1rem; 
            border-radius: 8px; 
            cursor: pointer; 
            transition: background 0.2s, transform 0.1s; 
            text-decoration: none; 
            display: inline-block; 
            margin-top: 1.5rem; 
            font-weight: 500;
          }
          .btn:hover { 
            background: #0369a1; 
            transform: translateY(-1px);
          }
          .btn:active {
            transform: translateY(0);
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>Google OAuth Consent</h2>
          <p>The app <strong>Email Router Service</strong> is requesting access to read and ingest your Google Mail notifications.</p>
          <p style="font-size: 0.85rem; color: #4b5563;">(Running in simulated developer mode without requiring cloud setup)</p>
          <a class="btn" href="/api/oauth/callback?code=mock_auth_code_xyz">Authorize App Access</a>
        </div>
      </body>
    </html>
  `);
});

app.get('/api/oauth/callback', async (req, res) => {
  const code = req.query.code as string;
  if (!code) {
    return res.status(400).send('Authorization code is missing.');
  }
  try {
    await oauthService.handleCallback(code);
    res.redirect('/');
  } catch (error: any) {
    res.status(500).send(`Authentication failed: ${error.message}`);
  }
});

app.get('/api/oauth/status', (req, res) => {
  res.json(oauthService.getTokenStore());
});

app.post('/api/oauth/logout', (req, res) => {
  oauthService.clearAuth();
  res.json({ message: 'Logged out successfully.' });
});

app.post('/api/oauth/toggle-mode', (req, res) => {
  const { mode } = req.body;
  try {
    oauthService.setMode(mode);
    res.json({ message: `Successfully switched to ${mode} mode.`, status: oauthService.getTokenStore() });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Routing Rules Management Endpoints
app.get('/api/routes', (req, res) => {
  res.json(routerService.getRules());
});

app.post('/api/routes', (req, res) => {
  const { pattern, destination, priority } = req.body;
  if (!pattern || !destination || priority === undefined) {
    return res.status(400).json({ error: 'Missing parameters (pattern, destination, priority).' });
  }
  const newRule = routerService.addRule({
    pattern,
    destination,
    priority: Number(priority),
  });
  res.status(201).json(newRule);
});

app.delete('/api/routes/:id', (req, res) => {
  const deleted = routerService.deleteRule(req.params.id);
  if (deleted) {
    res.json({ message: 'Routing rule deleted.' });
  } else {
    res.status(404).json({ error: 'Rule not found.' });
  }
});

// Ingestion Routes
app.use('/api', ingestionRouter);

// Serve static dashboard files
app.use(express.static(path.join(__dirname, '../public')));

// Catch-all route to serve dashboard index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Email Routing Service listening on http://localhost:${PORT}`);
  console.log(`🖥️  Open http://localhost:${PORT} in your browser to view Dashboard`);
  console.log(`⚙️  Running in ${oauthService.getMode().toUpperCase()} OAuth Mode by default`);
  console.log(`======================================================\n`);
});
