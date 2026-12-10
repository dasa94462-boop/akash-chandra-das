import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '64kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true, service: 'dentora-chamber'});
  });

  app.get('/api/sms/status', (_req, res) => {
    const configured = Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
    );
    res.json({configured});
  });

  app.post('/api/sms/send', async (req, res) => {
    const {to, message, channel} = req.body as {
      to?: unknown;
      message?: unknown;
      channel?: unknown;
    };

    if (typeof to !== 'string' || to.trim().length < 4 || to.trim().length > 30) {
      res.status(400).json({error: 'Invalid recipient phone number.'});
      return;
    }
    if (typeof message !== 'string' || message.trim().length < 1 || message.trim().length > 500) {
      res.status(400).json({error: 'Message must be 1-500 characters.'});
      return;
    }

    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_FROM_NUMBER;

    if (!sid || !token || !fromNumber) {
      res.json({
        ok: true,
        configured: false,
        mode: 'device-fallback',
        message: 'SMS gateway environment variables are not configured; use device SMS/WhatsApp launch or mark dispatched.',
      });
      return;
    }

    try {
      const normalizedTo = to.trim();
      const targetTo = channel === 'whatsapp' && !normalizedTo.startsWith('whatsapp:')
        ? `whatsapp:${normalizedTo}`
        : normalizedTo;
      const targetFrom = channel === 'whatsapp' && !fromNumber.startsWith('whatsapp:')
        ? `whatsapp:${fromNumber}`
        : fromNumber;

      const params = new URLSearchParams({
        To: targetTo,
        From: targetFrom,
        Body: message.trim(),
      });

      const basicAuth = Buffer.from(`${sid}:${token}`).toString('base64');
      const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const twilioBody = (await twilioRes.json()) as {sid?: string; message?: string};
      if (!twilioRes.ok) {
        res.status(502).json({
          ok: false,
          configured: true,
          error: twilioBody.message || 'SMS gateway rejected message.',
        });
        return;
      }

      res.json({
        ok: true,
        configured: true,
        mode: 'twilio',
        providerSid: twilioBody.sid || '',
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Failed to reach SMS gateway.',
      });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dentora Chamber server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
