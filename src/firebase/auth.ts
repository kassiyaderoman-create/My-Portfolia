import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ADMIN_OWNER_EMAIL, auth, db } from './config';

export interface AuthState {
  ready: boolean;
  user: User | null;
  isAdmin: boolean;
  checkingRole: boolean;
}

export async function verifyIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !db) return false;
  if (!user.emailVerified) return false;

  // Bootstrapped owner email verified via Google Sign-In
  if (user.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase()) {
    try {
      const adminRef = doc(db, 'admins', user.uid);
      const snap = await getDoc(adminRef);
      if (!snap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email: user.email,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Owner is still authorized via verified email token rule
    }
    return true;
  }

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function signInAdminWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
