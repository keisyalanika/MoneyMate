import {
  initializeApp,
  getApps,
  cert,
  type App,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getMessaging, type MulticastMessage } from 'firebase-admin/messaging';
import { deviceTokenRepository } from '../repositories/DeviceTokenRepository';

export interface PushPayload {
  title: string;
  body?: string | null;
  data?: Record<string, string>;
}

function loadServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) return null;

  let json = raw.trim();
  // Dukung dua format: JSON mentah atau string base64 dari file service account.
  if (!json.startsWith('{')) {
    try {
      json = Buffer.from(json, 'base64').toString('utf8');
    } catch {
      console.warn('[FCM] FIREBASE_SERVICE_ACCOUNT bukan JSON/base64 yang valid.');
      return null;
    }
  }

  try {
    return JSON.parse(json) as ServiceAccount;
  } catch (error) {
    console.warn('[FCM] Gagal parse FIREBASE_SERVICE_ACCOUNT:', (error as Error).message);
    return null;
  }
}

let cachedApp: App | null = null;

function getFirebaseApp(): App | null {
  if (cachedApp) return cachedApp;
  if (getApps().length > 0) {
    cachedApp = getApps()[0];
    return cachedApp;
  }

  const serviceAccount = loadServiceAccount();
  if (!serviceAccount) return null;

  cachedApp = initializeApp({ credential: cert(serviceAccount) });
  return cachedApp;
}

export function isFcmEnabled(): boolean {
  return getFirebaseApp() !== null;
}

/**
 * Kirim push notification ke banyak token FCM. Token yang tidak valid/kedaluwarsa
 * otomatis dihapus dari database.
 */
export async function sendPushToTokens(
  tokens: string[],
  payload: PushPayload
): Promise<{ successCount: number; failureCount: number }> {
  const uniqueTokens = [...new Set(tokens.filter(Boolean))];
  if (uniqueTokens.length === 0) return { successCount: 0, failureCount: 0 };

  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) {
    console.warn('[FCM] Dilewati: FIREBASE_SERVICE_ACCOUNT belum dikonfigurasi.');
    return { successCount: 0, failureCount: 0 };
  }

  const message: MulticastMessage = {
    tokens: uniqueTokens,
    notification: {
      title: payload.title,
      body: payload.body ?? '',
    },
    data: payload.data,
    android: { priority: 'high' },
    apns: { payload: { aps: { sound: 'default' } } },
  };

  try {
    const result = await getMessaging(firebaseApp).sendEachForMulticast(message);

    const invalidTokens: string[] = [];
    result.responses.forEach((response, index) => {
      const code = response.error?.code;
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        invalidTokens.push(uniqueTokens[index]);
      }
    });
    if (invalidTokens.length > 0) {
      await deviceTokenRepository.removeByTokens(invalidTokens);
    }

    return { successCount: result.successCount, failureCount: result.failureCount };
  } catch (error) {
    console.warn('[FCM] Gagal mengirim push:', (error as Error).message);
    return { successCount: 0, failureCount: uniqueTokens.length };
  }
}

export async function sendPushToUser(
  userId: number,
  payload: PushPayload
): Promise<{ successCount: number; failureCount: number }> {
  const tokens = await deviceTokenRepository.findTokensByUser(userId);
  return sendPushToTokens(tokens, payload);
}

export async function sendPushToUsers(
  userIds: number[],
  payload: PushPayload
): Promise<{ successCount: number; failureCount: number }> {
  const tokens = await deviceTokenRepository.findTokensByUsers(userIds);
  return sendPushToTokens(tokens, payload);
}
