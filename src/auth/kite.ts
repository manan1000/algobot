import { KiteConnect, Connect } from 'kiteconnect';
import dotenv from 'dotenv';
dotenv.config();

let kiteInstance: Connect | null = null;

export function getKite(): Connect {
  if (!kiteInstance) {
    kiteInstance = new KiteConnect({
      api_key: process.env.KITE_API_KEY as string,
    });
  }
  return kiteInstance;
}

export function getLoginUrl(): string {
  return getKite().getLoginURL();
}

export async function exchangeToken(requestToken: string): Promise<string> {
  const kite = getKite();
  const session = await kite.generateSession(
    requestToken,
    process.env.KITE_API_SECRET as string
  );
  kite.setAccessToken(session.access_token);
  return session.access_token;
}