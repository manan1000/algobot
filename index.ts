import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import { getLoginUrl, exchangeToken } from './src/auth/kite';
import { saveToken, isTokenValid } from './src/auth/token';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Health check — also tells you if token is valid
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    tokenValid: isTokenValid(),
    time: new Date().toISOString(),
  });
});

// Step 1: open this in browser to start login
app.get('/login', (_req: Request, res: Response) => {
  const url = getLoginUrl();
  res.redirect(url);
});

// Step 2: Zerodha redirects here after login
app.get('/callback', async (req: Request, res: Response) => {
  const { request_token, status } = req.query;

  if (status !== 'success' || !request_token) {
    console.error('[callback] Login failed:', req.query);
    return res.status(400).send('Login failed or cancelled.');
  }

  try {
    const accessToken = await exchangeToken(request_token as string);
    saveToken(accessToken);
    res.send('Login successful. Token stored. You can close this tab.');
    console.log('[callback] Token exchange successful.');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[callback] Token exchange failed:', message);
    res.status(500).send('Token exchange failed. Check server logs.');
  }
});

app.listen(PORT, () => {
  console.log(`[server] Running on port ${PORT}`);
  console.log(`[server] Visit https://kite.bitwits.xyz/login to authenticate`);
});