import React, { useEffect, useState } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {
  getDemoSocialUser,
  getSocialAuthErrorMessage,
  getSocialAuthSetupMessage,
  isSocialAuthDemoMode,
  signInWithSocialRedirect,
  signInWithSocialToken,
  updateSocialUserDisplayName,
} from './firebaseAuth';
import { isIosBrowser, isPwaInstalled, promptPwaInstall } from './pwaInstallation';

WebBrowser.maybeCompleteAuthSession();

const COLORS = {
  blue: '#174D76',
  orange: '#F9A619',
  border: '#B8BDC3',
  text: '#222222',
  muted: '#777777',
  white: '#FFFFFF',
  error: '#B3261E',
};

const LOGO = require('./assets/oullin-logo-cropped.png');
const NAME_MASCOT = require('./assets/mascote-name.png');
const EMAIL_MASCOT = require('./assets/mascote-email.png');
const WELCOME_BACKGROUND = require('./assets/email-delivery.png');
const FACEBOOK_ICON = require('./assets/facebook-icon.png');
const GOOGLE_ICON = require('./assets/google-icon.png');

function Splash({ onContinue }) {
  const { width, height } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;
  const isShort = height < 700;

  useEffect(() => {
    const screenTimer = setTimeout(onContinue, 3400);
    return () => clearTimeout(screenTimer);
  }, [onContinue]);

  return (
    <View style={styles.splash}>
      <StatusBar hidden />
      <View style={styles.splashLogoContainer}>
        <Image
          accessibilityLabel="Logo Oullin"
          source={LOGO}
          style={[
            styles.splashLogo,
            isWide && styles.splashLogoWide,
            isShort && styles.splashLogoShort,
          ]}
          resizeMode="contain"
        />
      </View>
      <Text
        maxFontSizeMultiplier={1}
        style={styles.splashTagline}
      >
        {'Mais seguran\u00e7a no prato.'}
      </Text>
    </View>
  );
}

function SocialButton({ label, iconSource, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.socialButton, disabled && styles.socialButtonDisabled]}
    >
      {!!iconSource && <Image source={iconSource} style={styles.socialIcon} resizeMode="contain" />}
      <Text style={styles.socialText}>{label}</Text>
    </Pressable>
  );
}

function NativeSocialButtons({ busyProvider, onBusyChange, onAuthenticated, onNotice }) {
  const googleAndroidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
  const [googleRequest, , promptGoogle] = Google.useIdTokenAuthRequest({
    androidClientId: googleAndroidClientId || 'not-configured',
    iosClientId: googleIosClientId || 'not-configured',
    scopes: ['profile', 'email'],
  });
  const [facebookRequest, , promptFacebook] = Facebook.useAuthRequest({
    clientId: facebookAppId || 'not-configured',
    scopes: ['public_profile', 'email'],
  });

  async function signIn(provider) {
    onNotice('');
    const setupMessage = getSocialAuthSetupMessage(provider);
    if (setupMessage) {
      onNotice(setupMessage);
      return;
    }

    if (isSocialAuthDemoMode()) {
      onAuthenticated(getDemoSocialUser(provider), provider);
      return;
    }

    const request = provider === 'google' ? googleRequest : facebookRequest;
    if (!request) {
      onNotice(`Não foi possível preparar o acesso com ${provider}. Confira a configuração OAuth.`);
      return;
    }

    onBusyChange(provider);
    try {
      const result = await (provider === 'google' ? promptGoogle() : promptFacebook());
      if (result.type !== 'success') return;

      const token = provider === 'google'
        ? result.params.id_token
        : result.authentication?.accessToken || result.params.access_token;
      const user = await signInWithSocialToken(provider, token);
      onAuthenticated(user, provider);
    } catch (error) {
      console.error(`Não foi possível autenticar com ${provider}.`, error);
      onNotice(getSocialAuthErrorMessage(error, provider));
    } finally {
      onBusyChange('');
    }
  }

  return (
    <>
      <SocialButton
        disabled={Boolean(busyProvider)}
        iconSource={FACEBOOK_ICON}
        label={busyProvider === 'facebook' ? 'Conectando...' : 'Continue com Facebook'}
        onPress={() => signIn('facebook')}
      />
      <SocialButton
        disabled={Boolean(busyProvider)}
        iconSource={GOOGLE_ICON}
        label={busyProvider === 'google' ? 'Conectando...' : 'Continue com Google'}
        onPress={() => signIn('google')}
      />
    </>
  );
}

function RegistrationOptions({ authNotice, onContinue, onSocialAuthenticated }) {
  const [notice, setNotice] = useState(authNotice);
  const [installNotice, setInstallNotice] = useState('');
  const [phone, setPhone] = useState('');
  const [busyProvider, setBusyProvider] = useState('');
  const [showInstallButton, setShowInstallButton] = useState(
    Platform.OS === 'web' && !isPwaInstalled(),
  );
  const { width, height } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;
  const isShort = height < 700;

  useEffect(() => {
    if (authNotice) setNotice(authNotice);
  }, [authNotice]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;

    const handleAppInstalled = () => setShowInstallButton(false);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => window.removeEventListener('appinstalled', handleAppInstalled);
  }, []);

  function continueWithPhone() {
    const digits = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (digits.length !== 10 && digits.length !== 11) {
      setNotice('Digite um telefone com DDD para continuar.');
      return;
    }
    setNotice('O cadastro por SMS ainda não está configurado. Use Google, Facebook ou email.');
  }

  async function signInOnWeb(provider) {
    setNotice('');
    const setupMessage = getSocialAuthSetupMessage(provider);
    if (setupMessage) {
      setNotice(setupMessage);
      return;
    }

    if (isSocialAuthDemoMode()) {
      onSocialAuthenticated(getDemoSocialUser(provider), provider);
      return;
    }

    setBusyProvider(provider);
    try {
      await signInWithSocialRedirect(provider);
    } catch (error) {
      console.error(`Não foi possível autenticar com ${provider}.`, error);
      setNotice(getSocialAuthErrorMessage(error, provider));
    } finally {
      setBusyProvider('');
    }
  }

  async function installApp() {
    setInstallNotice('');
    try {
      const outcome = await promptPwaInstall();
      if (outcome === 'unavailable') {
        setInstallNotice(isIosBrowser()
          ? 'No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.'
          : 'Abra o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.');
      }
    } catch (error) {
      console.error('Não foi possível iniciar a instalação do Oullin.', error);
      setInstallNotice('Não foi possível abrir a instalação agora. Tente pelo menu do navegador.');
    }
  }

  return (
    <ImageBackground
      accessibilityLabel="Pessoas trocando uma entrega da Oullin"
      imageStyle={[
        styles.welcomeBackgroundImage,
        isWide && styles.welcomeBackgroundImageWide,
      ]}
      resizeMode="cover"
      source={WELCOME_BACKGROUND}
      style={styles.registrationScreen}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {showInstallButton && (
        <SafeAreaView
          edges={['top']}
          pointerEvents="box-none"
          style={styles.installButtonOverlay}
        >
          <Pressable
            accessibilityLabel="Instalar Oullin"
            accessibilityRole="button"
            onPress={installApp}
            style={({ pressed }) => [styles.installButton, pressed && styles.installButtonPressed]}
          >
            <Text style={styles.installButtonIcon}>↓</Text>
          </Pressable>
          {!!installNotice && (
            <Text accessibilityRole="alert" style={styles.installNotice}>
              {installNotice}
            </Text>
          )}
        </SafeAreaView>
      )}
      <View style={[styles.registrationContent, isWide && styles.registrationContentWide]}>
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.registrationPanel,
            isWide && styles.registrationPanelWide,
            isShort && styles.registrationPanelShort,
          ]}
        >
          <View style={styles.phoneRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Country: Brazil, code +55"
              onPress={() => setNotice('Country selected: Brazil (+55).')}
              style={styles.countryButton}
            >
              <Text style={styles.countryFlag}>{'\uD83C\uDDE7\uD83C\uDDF7'}</Text>
              <Text style={styles.countryChevron}>v</Text>
            </Pressable>
            <TextInput
              accessibilityLabel="Telefone"
              autoComplete="tel"
              keyboardType="phone-pad"
              onChangeText={setPhone}
              placeholder="+55 (11) 90028-9222"
              placeholderTextColor="#333333"
              style={styles.phoneInput}
              value={phone}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={continueWithPhone}
            style={styles.phoneContinueButton}
          >
            <Text style={styles.phoneContinueText}>Continuar</Text>
          </Pressable>
          {!!notice && <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.orText}>ou</Text>
            <View style={styles.divider} />
          </View>
          {Platform.OS === 'web' || isSocialAuthDemoMode() ? (
            <>
              <SocialButton
                disabled={Boolean(busyProvider)}
                iconSource={FACEBOOK_ICON}
                label={busyProvider === 'facebook' ? 'Conectando...' : 'Continue com Facebook'}
                onPress={() => signInOnWeb('facebook')}
              />
              <SocialButton
                disabled={Boolean(busyProvider)}
                iconSource={GOOGLE_ICON}
                label={busyProvider === 'google' ? 'Conectando...' : 'Continue com Google'}
                onPress={() => signInOnWeb('google')}
              />
            </>
          ) : (
            <NativeSocialButtons
              busyProvider={busyProvider}
              onAuthenticated={onSocialAuthenticated}
              onBusyChange={setBusyProvider}
              onNotice={setNotice}
            />
          )}
          {isSocialAuthDemoMode() && (
            <Text style={styles.demoAuthNotice}>
              Acesso simulado para apresentação; nenhuma conta externa é conectada.
            </Text>
          )}
          <SocialButton label="Continue com email" onPress={onContinue} />
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

function EmailScreen({ email, onChangeEmail, onBack, onContinue }) {
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;

  function continueToName() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Informe um email válido para continuar.');
      return;
    }
    setError('');
    onContinue();
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.formScreen}
    >
      <SafeAreaView style={[styles.emailContent, isWide && styles.formContentWide]}>
        <View>
          <Text style={styles.formTitle}>Entre com seu email</Text>
          <Text style={styles.formHint}>Adicione seu e-mail para criar sua conta</Text>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={(value) => {
              onChangeEmail(value);
              if (error) setError('');
            }}
            onSubmitEditing={continueToName}
            placeholder="seuemail@exemplo.com"
            placeholderTextColor="#C0C0C0"
            returnKeyType="next"
            style={styles.input}
            value={email}
          />
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </View>
        <Image
          accessibilityLabel="Mascote Oullin"
          pointerEvents="none"
          source={EMAIL_MASCOT}
          style={styles.emailMascot}
          resizeMode="contain"
        />
        <View style={styles.formActions}>
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={continueToName} style={styles.continueButton}>
            <Text style={styles.continueText}>Continuar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

function NameScreen({
  email,
  initialFirstName = '',
  initialLastName = '',
  identityProvider = '',
  identityUid = '',
  isDemo = false,
  onBack,
  onComplete,
}) {
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;

  async function completeRegistration() {
    if (!firstName.trim() || !lastName.trim()) {
      setError('Informe seu nome e sobrenome para continuar.');
      return;
    }
    const registration = {
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(identityProvider ? { authProvider: identityProvider } : {}),
      ...(identityUid ? { uid: identityUid } : {}),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(isDemo ? { isDemo: true } : {}),
    };
    if (identityProvider && !isDemo) {
      try {
        await updateSocialUserDisplayName(`${registration.firstName} ${registration.lastName}`);
      } catch (error) {
        console.error('Não foi possível salvar o nome na conta social.', error);
        setError('Não foi possível salvar seu nome na conta. Tente novamente.');
        return;
      }
    }
    onComplete(registration);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.formScreen}
    >
      <SafeAreaView style={[styles.nameContent, isWide && styles.formContentWide]}>
        <Image source={NAME_MASCOT} style={styles.topMascot} resizeMode="contain" />
        <Text style={styles.formTitle}>Qual é seu nome?</Text>
        <Text style={styles.formHint}>Informe seu nome para concluir o cadastro</Text>
        <TextInput
          accessibilityLabel="Primeiro nome"
          autoComplete="given-name"
          onChangeText={(value) => {
            setFirstName(value);
            if (error) setError('');
          }}
          placeholder="Insira o primeiro nome"
          placeholderTextColor={COLORS.border}
          returnKeyType="next"
          style={styles.input}
          value={firstName}
        />
        <TextInput
          accessibilityLabel="Sobrenome"
          autoComplete="family-name"
          onChangeText={(value) => {
            setLastName(value);
            if (error) setError('');
          }}
          onSubmitEditing={completeRegistration}
          placeholder="Insira o sobrenome"
          placeholderTextColor={COLORS.border}
          returnKeyType="done"
          style={styles.input}
          value={lastName}
        />
        {!!(email || identityProvider) && (
          <Text style={styles.emailSummary}>
            {email
              ? `Email: ${email}`
              : `Conta ${identityProvider === 'google' ? 'Google' : 'Facebook'}`}
          </Text>
        )}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <View style={styles.formActions}>
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={completeRegistration}
            style={styles.continueButton}
          >
            <Text style={styles.continueText}>Continuar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

export default function OnboardingScreen({ authNotice = '', onComplete }) {
  const [screen, setScreen] = useState('splash');
  const [email, setEmail] = useState('');
  const [socialName, setSocialName] = useState({ firstName: '', lastName: '' });
  const [socialProvider, setSocialProvider] = useState('');
  const [socialUid, setSocialUid] = useState('');
  const [socialIsDemo, setSocialIsDemo] = useState(false);

  function completeSocialSignIn(user, provider) {
    setSocialIsDemo(user.isDemo === true);
    const [firstName = '', ...lastNameParts] = (user.displayName || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const lastName = lastNameParts.join(' ');

    if (firstName && lastName) {
      onComplete({
        ...(user.email ? { email: user.email } : {}),
        authProvider: provider,
        firstName,
        lastName,
        uid: user.uid,
        ...(user.isDemo ? { isDemo: true } : {}),
      });
      return;
    }

    setEmail(user.email || '');
    setSocialName({ firstName, lastName });
    setSocialProvider(provider);
    setSocialUid(user.uid);
    setScreen('name');
  }

  if (screen === 'splash') {
    return <Splash onContinue={() => setScreen('registration')} />;
  }
  if (screen === 'registration') {
    return (
      <RegistrationOptions
        authNotice={authNotice}
        onContinue={() => {
          setSocialProvider('');
          setSocialName({ firstName: '', lastName: '' });
          setSocialUid('');
          setSocialIsDemo(false);
          setScreen('email');
        }}
        onSocialAuthenticated={completeSocialSignIn}
      />
    );
  }
  if (screen === 'email') {
    return (
      <EmailScreen
        email={email}
        onBack={() => setScreen('registration')}
        onChangeEmail={setEmail}
        onContinue={() => setScreen('name')}
      />
    );
  }
  return (
    <NameScreen
      email={email}
      identityProvider={socialProvider}
      initialFirstName={socialName.firstName}
      initialLastName={socialName.lastName}
      identityUid={socialUid}
      isDemo={socialIsDemo}
      onBack={() => setScreen(socialProvider ? 'registration' : 'email')}
      onComplete={onComplete}
    />
  );
}

const styles = StyleSheet.create({
  splash: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    width: '100%',
  },
  splashLogoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  splashLogo: {
    height: 85,
    width: 250,
  },
  splashLogoWide: {
    height: 120,
    width: 360,
  },
  splashLogoShort: {
    height: 72,
    width: 220,
  },
  splashTagline: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '400',
    includeFontPadding: false,
    lineHeight: 22,
    marginTop: 6,
    paddingHorizontal: 16,
    textAlign: 'center',
    width: '100%',
  },
  registrationScreen: {
    flex: 1,
  },
  installButtonOverlay: {
    alignItems: 'flex-end',
    left: 0,
    paddingHorizontal: 16,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 2,
  },
  installButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderColor: 'rgba(23,77,118,0.2)',
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  installButtonPressed: {
    opacity: 0.75,
  },
  installButtonIcon: {
    color: COLORS.blue,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28,
  },
  installNotice: {
    backgroundColor: COLORS.white,
    borderColor: '#E4E8EC',
    borderRadius: 8,
    borderWidth: 1,
    color: COLORS.blue,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    maxWidth: 240,
    paddingHorizontal: 12,
    paddingVertical: 8,
    textAlign: 'right',
  },
  welcomeBackgroundImage: {
    height: '62%',
    width: '100%',
  },
  welcomeBackgroundImageWide: {
    height: '100%',
  },
  registrationContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  registrationContentWide: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 48,
  },
  registrationPanel: {
    alignSelf: 'center',
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxWidth: 480,
    paddingBottom: 6,
    paddingHorizontal: 27,
    paddingTop: 14,
    width: '96%',
  },
  registrationPanelWide: {
    alignSelf: 'flex-end',
    borderRadius: 24,
    maxWidth: 520,
    paddingHorizontal: 32,
    paddingVertical: 24,
    width: 520,
  },
  registrationPanelShort: {
    paddingBottom: 4,
    paddingTop: 8,
  },
  phoneRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 36,
    marginBottom: 10,
  },
  countryButton: {
    alignItems: 'center',
    backgroundColor: '#FFF9E9',
    borderRadius: 7,
    flexDirection: 'row',
    height: 36,
    justifyContent: 'center',
    marginRight: 8,
    width: 55,
  },
  countryFlag: {
    fontSize: 18,
  },
  countryChevron: {
    color: '#555555',
    fontSize: 12,
    marginLeft: 4,
  },
  phoneInput: {
    backgroundColor: '#FFF9E9',
    borderRadius: 7,
    color: COLORS.text,
    flex: 1,
    fontSize: 13,
    height: 36,
    paddingHorizontal: 12,
  },
  phoneContinueButton: {
    alignItems: 'center',
    backgroundColor: '#FFB703',
    borderRadius: 8,
    height: 34,
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.65,
  },
  phoneContinueText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '500',
  },
  notice: {
    color: '#A33A2F',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 5,
    textAlign: 'center',
  },
  demoAuthNotice: {
    color: COLORS.blue,
    fontSize: 10,
    lineHeight: 14,
    marginBottom: 4,
    textAlign: 'center',
  },
  dividerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginVertical: 10,
  },
  divider: {
    backgroundColor: '#9AA6B2',
    flex: 1,
    height: 1,
  },
  orText: {
    color: COLORS.blue,
    fontSize: 11,
    marginHorizontal: 12,
  },
  socialButton: {
    alignItems: 'center',
    borderColor: '#FFB703',
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    height: 34,
    justifyContent: 'center',
    marginBottom: 8,
  },
  socialButtonDisabled: {
    opacity: 0.65,
  },
  socialIcon: {
    height: 16,
    left: 35,
    position: 'absolute',
    width: 16,
  },
  socialText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: '600',
  },
  formScreen: {
    backgroundColor: COLORS.white,
    flex: 1,
  },
  emailContent: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 88,
  },
  emailMascot: {
    alignSelf: 'flex-start',
    height: 100,
    marginBottom: 22,
    marginLeft: -22,
    marginTop: 'auto',
    width: 100,
  },
  nameContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  formContentWide: {
    alignSelf: 'center',
    maxWidth: 620,
    paddingHorizontal: 32,
    width: '100%',
  },
  topMascot: {
    alignSelf: 'flex-end',
    height: 75,
    marginRight: -32,
    marginTop: -25,
    width: 96,
  },
  formTitle: {
    color: COLORS.blue,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 25,
  },
  formHint: {
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 18,
  },
  input: {
    borderColor: Platform.select({ web: '#0D4889', default: COLORS.border }),
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
    height: 54,
    marginBottom: 20,
    paddingHorizontal: 14,
  },
  error: {
    color: COLORS.error,
    fontSize: 12,
    marginBottom: 12,
    marginTop: -12,
  },
  emailSummary: {
    color: COLORS.muted,
    fontSize: 13,
    marginBottom: 16,
    marginTop: -12,
  },
  formActions: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 100,
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  backArrow: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 32,
  },
  continueButton: {
    alignItems: 'center',
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    height: 54,
    justifyContent: 'center',
    width: 190,
  },
  continueText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
