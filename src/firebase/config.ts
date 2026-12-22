import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

export const ADMIN_OWNER_EMAIL = 'limalili098765@gmail.com';

const metaEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

const resolvedConfig = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY || appletConfig.apiKey,
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain,
  projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId,
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket,
  messagingSenderId:
    metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId,
  appId: metaEnv.VITE_FIREBASE_APP_ID || appletConfig.appId,
};

const resolvedDatabaseId =
  metaEnv.VITE_FIREBASE_FIRESTORE_DATABASE_ID || appletConfig.firestoreDatabaseId;

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey && resolvedConfig.projectId && resolvedConfig.appId,
);

export const isStorageConfigured = Boolean(
  isFirebaseConfigured && resolvedConfig.storageBucket,
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  appInstance = initializeApp(resolvedConfig);
  authInstance = getAuth(appInstance);
  dbInstance = resolvedDatabaseId
    ? getFirestore(appInstance, resolvedDatabaseId)
    : getFirestore(appInstance);
  if (isStorageConfigured) {
    storageInstance = getStorage(appInstance);
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const storage = storageInstance;
export const firebaseMeta = {
  projectId: resolvedConfig.projectId || '',
  databaseId: resolvedDatabaseId || '(default)',
  storageBucket: resolvedConfig.storageBucket || '',
  authDomain: resolvedConfig.authDomain || '',
};

let connectionChecked = false;

export async function testFirestoreConnection(): Promise<{
  ok: boolean;
  offline: boolean;
  error?: string;
}> {
  if (!dbInstance) {
    return { ok: false, offline: true, error: 'Firebase is not configured.' };
  }
  if (connectionChecked) {
    return { ok: true, offline: false };
  }
  connectionChecked = true;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const offline = message.toLowerCase().includes('client is offline');
    if (offline) {
      console.error('Please check your Firebase configuration.');
    }
    return { ok: !offline, offline, error: offline ? message : undefined };
  }
}
