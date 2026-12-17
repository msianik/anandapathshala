import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import authLoginHandler from './api/auth-login';
import portalAgentHandler from './api/portal-agent';
import kidsBondhuHandler from './api/kids-bondhu';
import errorAgentHandler from './api/error-agent';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 8080);

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Support JSON payloads including base64 audio clips for voice AI agents
app.use(express.json({ limit: '15mb' }));

// Global HTTP Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Permissions-Policy', 'geolocation=(), payment=(), usb=()');
  next();
});

// Cloud Run health check
app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true, service: 'ananda-pathshala-api' });
});

// Mount API routes (compatible with both Firebase Hosting rewrites & direct Cloud Run access)
const wrap =
  (fn: (req: any, res: any) => Promise<void>) =>
  async (req: Request, res: Response): Promise<void> => {
    try {
      await fn(req, res);
    } catch (err) {
      console.error('[CloudRun Server] Unhandled API error:', err);
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: 'Internal Server Error' });
      }
    }
  };

app.all('/api/auth-login', wrap(authLoginHandler));
app.all('/api/portal-agent', wrap(portalAgentHandler));
app.all('/api/kids-bondhu', wrap(kidsBondhuHandler));
app.all('/api/error-agent', wrap(errorAgentHandler));

// Serve built Vite SPA if dist/ exists (allows running standalone on Cloud Run too)
const distDir = path.resolve(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (
          filePath.endsWith('index.html') ||
          filePath.endsWith('version.json') ||
          filePath.endsWith('sw.js')
        ) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    })
  );

  app.get('*', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Ananda Pathshala] Google Cloud Run server listening on port ${PORT}`);
});
