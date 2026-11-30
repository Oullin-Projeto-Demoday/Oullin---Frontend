import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { getPersistentFirebaseAuth } from './firebaseAuthPersistence';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const requiredFirebaseFields = ['apiKey', 'authDomain', 'projectId', 'appId'];
const socialAuthMode = process.env.EXPO_PUBLIC_SOCIAL_AUTH_MODE || 'demo';

export function isFirebaseConfigured() {
  return requiredFirebaseFields.every((field) => Boolean(firebaseConfig[field]));
}

export function isSocialAuthDemoMode() {
  return socialAuthMode === 'demo';
}

export function getDemoSocialUser(provider) {
  const demoUsers = {
    facebook: {
      displayName: '',
      email: 'bruna.facebook@oullin.example',
      uid: 'demo-facebook-user',
    },
    google: {
      displayName: '',
      email: 'ana.google@oullin.example',
      uid: 'demo-google-user',
    },
  };
  const user = demoUsers[provider];
  if (!user) throw new Error(`Provedor de demonstração inválido: ${provider}`);
  return { ...user, isDemo: true };
}

export function getSocialAuthSetupMessage(provider) {
  if (isSocialAuthDemoMode()) return '';
  if (socialAuthMode !== 'firebase') {
    return 'EXPO_PUBLIC_SOCIAL_AUTH_MODE deve ser demo ou firebase.';
  }
  if (!isFirebaseConfigured()) {
    return 'Configure as variáveis EXPO_PUBLIC_FIREBASE_* em mobile/.env.local e reinicie o Expo.';
  }

  if (Platform.OS === 'web') return '';

  if (provider === 'google') {
    const clientId = Platform.OS === 'android'
      ? process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
      : process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    if (!clientId) {
      return `Configure EXPO_PUBLIC_GOOGLE_${Platform.OS.toUpperCase()}_CLIENT_ID em mobile/.env.local.`;
    }
  }

  if (provider === 'facebook' && !process.env.EXPO_PUBLIC_FACEBOOK_APP_ID) {
    return 'Configure EXPO_PUBLIC_FACEBOOK_APP_ID em mobile/.env.local.';
  }

  return '';
}

export function getFirebaseAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase Authentication não está configurado.');
  }
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getPersistentFirebaseAuth(app);
}

function getProvider(provider) {
  if (provider === 'google') return new GoogleAuthProvider();
  if (provider === 'facebook') return new FacebookAuthProvider();
  throw new Error(`Provedor de autenticação inválido: ${provider}`);
}

export async function signInWithSocialRedirect(provider) {
  await signInWithRedirect(getFirebaseAuth(), getProvider(provider));
}

export async function signInWithSocialToken(provider, token) {
  if (!token) throw new Error(`O provedor ${provider} não retornou um token de autenticação.`);

  const authProvider = getProvider(provider);
  const credential = provider === 'google'
    ? GoogleAuthProvider.credential(token)
    : FacebookAuthProvider.credential(token);
  const result = await signInWithCredential(getFirebaseAuth(), credential);
  return result.user;
}

export async function updateSocialUserDisplayName(displayName) {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error('Não há uma conta social autenticada para atualizar.');
  await updateProfile(user, { displayName });
}

export function getSocialAuthErrorMessage(error, provider) {
  if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
    return '';
  }
  if (error?.code === 'auth/operation-not-allowed') {
    return `Ative o acesso com ${provider} em Authentication > Sign-in method no Firebase.`;
  }
  if (error?.code === 'auth/unauthorized-domain') {
    return 'Adicione o domínio atual em Authentication > Settings > Authorized domains no Firebase.';
  }
  if (error?.code === 'auth/account-exists-with-different-credential') {
    return 'Já existe uma conta com este email usando outro método de entrada.';
  }
  if (error?.code === 'auth/network-request-failed') {
    return 'Não foi possível conectar. Verifique sua internet e tente novamente.';
  }
  return `Não foi possível entrar com ${provider}. Confira a configuração e tente novamente.`;
}
