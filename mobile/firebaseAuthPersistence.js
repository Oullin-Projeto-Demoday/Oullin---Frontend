import { getAuth } from 'firebase/auth';

export function getPersistentFirebaseAuth(app) {
  return getAuth(app);
}
