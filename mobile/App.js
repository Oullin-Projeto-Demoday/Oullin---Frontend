import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationBar } from 'expo-navigation-bar';
import { getRedirectResult, onAuthStateChanged, signOut } from 'firebase/auth';
import AddressScreen from './AddressScreen';
import BottomNavigation from './BottomNavigation';
import CartScreen from './CartScreen';
import DeliveryScreen from './DeliveryScreen';
import OrderSummaryScreen from './OrderSummaryScreen';
import PayScreen from './PayScreen';
import PixScreen from './PixScreen';
import ProfileScreen from './ProfileScreen';
import {
  FOODS,
  HomeScreen,
  NotificationsScreen,
  RegistrationCompleteScreen,
} from './HomeScreens';
import OnboardingScreen from './OnboardingScreen';
import SearchScreen from './SearchScreen';
import {
  getFirebaseAuth,
  getSocialAuthErrorMessage,
  isFirebaseConfigured,
  isSocialAuthDemoMode,
} from './firebaseAuth';

const COLORS = {
  amber: '#FFB400',
  blue: '#124F8C',
  text: '#101010',
  muted: '#777777',
  border: '#D5D5D5',
  white: '#FFFFFF',
};

const ROUTES = {
  onboarding: 'onboarding',
  registrationComplete: 'registrationComplete',
  home: 'home',
  search: 'search',
  orders: 'orders',
  preferences: 'preferences',
  profile: 'profile',
  address: 'address',
  notifications: 'notifications',
  payment: 'payment',
  pix: 'pix',
  delivery: 'delivery',
  summary: 'summary',
};

const PROFILE_PREFERENCES_STORAGE_KEY = '@oullin/profile-preferences';

const TAB_ROUTES = {
  Início: ROUTES.home,
  Buscar: ROUTES.search,
  Pedidos: ROUTES.orders,
  Perfil: ROUTES.profile,
};

function getProductPriceInCents(product) {
  if (Number.isInteger(product.priceCents) && product.priceCents >= 0) {
    return product.priceCents;
  }

  const price = String(product.price || '').replace(/[^\d,.-]/g, '');
  const normalizedPrice = price.includes(',')
    ? price.replace(/\./g, '').replace(',', '.')
    : price;
  const amount = Number(normalizedPrice);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
}

const QUESTIONS = [
  {
    id: 'restrictions',
    title: 'O que precisamos evitar no seu prato?',
    label: 'Selecionar restrições',
    options: [
      'Intolerância à lactose',
      'Doença celíaca',
      'Sensibilidade ao glúten',
      'Alergia à proteína do leite de vaca',
      'Alergia a amendoim e castanhas',
      'Alergia a frutos do mar',
      'Alergia a ovos',
      'Alergia à soja',
      'Diabetes',
      'Hipertensão',
      'Vegetarianismo',
      'Veganismo',
      'Alimentação Kosher',
      'Alimentação Halal',
      'Restrição a sódio',
      'Restrição a açúcar',
      'Intolerância a Frutose',
      'Alergia a corantes artificiais',
      'Alergia a conservantes',
    ],
  },
  {
    id: 'sensitivity',
    title: 'Qual é o seu nível de sensibilidade para esses ingredientes?',
    label: 'Escolha um nível para cada restrição selecionada',
    options: [
      'Severa / Anafilaxia / Celíaca',
      'Intolerância Moderada',
      'Preferência Alimentar',
    ],
    perRestriction: true,
  },
  {
    id: 'crossContamination',
    title: 'Precisamos ter atenção com contaminação cruzada?',
    label: 'Selecione as opções',
    options: ['Sim, zero traços', 'Não, apenas sem o ingrediente direto'],
    singleSelect: true,
  },
  {
    id: 'favoriteFoods',
    title: 'Selecionar refeições prediletas',
    label: 'Selecione as opções',
    options: [
      'Pão francês',
      'Pizza',
      'Bolo',
      'Salgadinho de festa',
      'Chocolate',
      'Massa folhada',
      'Sorvete',
      'Molho de tomate',
      'Bolacha recheada',
      'Pão de fôrma',
      'Hambúrguer',
      'Comida japonesa',
      'Sobremesas',
      'Cerveja',
      'Queijo',
      'Iogurte',
      'Pratos congelados',
      'Doces de festa',
      'Pão de queijo',
    ],
  },
];

function SelectionField({ question, selected, onToggle }) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const selectedSummary = selected.length
    ? `${selected[0]}${selected.length > 1 ? ` + ${selected.length - 1}` : ''}`
    : 'Pesquisar';
  const filteredOptions = question.options.filter((option) =>
    option.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')),
  );

  function toggleExpanded() {
    setExpanded((isExpanded) => !isExpanded);
    setSearch('');
  }

  return (
    <View style={styles.question}>
      <Text style={styles.questionTitle}>{question.title}</Text>
      <Text style={styles.fieldLabel}>{question.label}</Text>
      <View style={styles.dropdown}>
        {expanded ? (
          <View style={styles.searchRow}>
            <TextInput
              accessibilityLabel={`Pesquisar em ${question.label.toLocaleLowerCase('pt-BR')}`}
              autoCapitalize="none"
              onChangeText={setSearch}
              placeholder="Pesquisar"
              placeholderTextColor={COLORS.muted}
              returnKeyType="search"
              style={styles.searchInput}
              value={search}
            />
            <Pressable
              accessibilityLabel="Fechar opções"
              accessibilityRole="button"
              accessibilityState={{ expanded: true }}
              onPress={toggleExpanded}
              style={styles.chevronButton}
            >
              <View style={[styles.chevron, styles.chevronUp]}>
                <View style={[styles.chevronArm, styles.chevronArmLeft]} />
                <View style={[styles.chevronArm, styles.chevronArmRight]} />
              </View>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityLabel={selected.length
              ? `Selecionadas: ${selected.join(', ')}`
              : 'Pesquisar opções'}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={toggleExpanded}
            style={styles.collapsedField}
          >
            <Text
              numberOfLines={1}
              style={[styles.collapsedText, selected.length > 0 && styles.selectedSummary]}
            >
              {selectedSummary}
            </Text>
            <View style={styles.chevron}>
              <View style={[styles.chevronArm, styles.chevronArmLeft]} />
              <View style={[styles.chevronArm, styles.chevronArmRight]} />
            </View>
          </Pressable>
        )}
        {expanded && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            style={styles.optionsList}
          >
            {filteredOptions.length ? (
              filteredOptions.map((option) => {
                const checked = selected.includes(option);
                return (
                  <Pressable
                    accessibilityRole={question.singleSelect ? 'radio' : 'checkbox'}
                    accessibilityState={{ checked }}
                    key={option}
                    onPress={() => onToggle(option)}
                    style={styles.optionRow}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        question.singleSelect && styles.radio,
                        checked && (question.singleSelect ? styles.radioChecked : styles.checkboxChecked),
                      ]}
                    >
                      {checked && question.singleSelect
                        ? <View style={styles.radioDot} />
                        : checked && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={styles.optionText}>{option}</Text>
                  </Pressable>
                );
              })
            ) : (
              <Text style={styles.emptySearch}>Nenhuma opção encontrada.</Text>
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function SensitivityField({ question, restrictions, values, onSelect }) {
  return (
    <View style={styles.question}>
      <Text style={styles.questionTitle}>{question.title}</Text>
      <Text style={styles.fieldLabel}>{question.label}</Text>
      {restrictions.length ? restrictions.map((restriction) => {
        const selectedLevel = Array.isArray(values)
          ? values[0]
          : values[restriction];
        return (
          <View key={restriction} style={styles.sensitivityGroup}>
            <Text style={styles.sensitivityRestriction}>{restriction}</Text>
            {question.options.map((level) => {
              const selected = selectedLevel === level;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  key={level}
                  onPress={() => onSelect(restriction, level)}
                  style={styles.sensitivityOption}
                >
                  <View style={[styles.radio, selected && styles.radioSelected]}>
                    {selected && <View style={styles.radioDot} />}
                  </View>
                  <Text style={styles.sensitivityOptionText}>{level}</Text>
                </Pressable>
              );
            })}
          </View>
        );
      }) : (
        <Text style={styles.sensitivityEmpty}>
          Selecione primeiro as restrições alimentares.
        </Text>
      )}
    </View>
  );
}

function PreferencesScreen({
  onBack,
  onContinue,
  continueLabel = 'Continuar',
  selections,
  setSelections,
}) {

  function toggleOption(questionId, option) {
    setSelections((current) => {
      const selected = current[questionId] || [];
      const next = questionId === 'crossContamination'
        ? (selected.includes(option) ? [] : [option])
        : selected.includes(option)
          ? selected.filter((item) => item !== option)
          : [...selected, option];
      const updated = { ...current, [questionId]: next };
      if (questionId === 'restrictions') {
        const sensitivity = { ...(current.sensitivity || {}) };
        Object.keys(sensitivity).forEach((restriction) => {
          if (!next.includes(restriction)) delete sensitivity[restriction];
        });
        updated.sensitivity = sensitivity;
      }
      return updated;
    });
  }

  function setSensitivity(restriction, level) {
    setSelections((current) => ({
      ...current,
      sensitivity: {
        ...(Array.isArray(current.sensitivity) ? {} : current.sensitivity),
        [restriction]: level,
      },
    }));
  }

  return (
    <View style={styles.screen}>
      <Pressable
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        onPress={onBack}
        style={styles.backButton}
      >
        <Text style={styles.backArrow}>‹</Text>
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {QUESTIONS.map((question) => question.perRestriction ? (
          <SensitivityField
            key={question.id}
            onSelect={setSensitivity}
            question={question}
            restrictions={selections.restrictions || []}
            values={selections[question.id] || {}}
          />
        ) : (
          <SelectionField
            key={question.id}
            onToggle={(option) => toggleOption(question.id, option)}
            question={question}
            selected={selections[question.id] || []}
          />
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={onContinue}
          style={({ pressed }) => [styles.continueButton, pressed && styles.pressed]}
        >
          <Text style={styles.continueText}>{continueLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PlaceholderScreen({ tab }) {
  const isOrders = tab === ROUTES.orders;
  const isProfile = tab === ROUTES.profile;

  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>
        {isOrders ? 'Seus pedidos' : isProfile ? 'Seu perfil' : 'Bem-vindo ao Oullin'}
      </Text>
      <Text style={styles.placeholderDescription}>
        {isOrders
          ? 'Seus pedidos aparecerão aqui quando você fizer uma compra.'
          : isProfile
            ? 'Para completar seu perfil alimentar e endereço, acesse as notificações.'
          : 'Esta tela ainda está sendo preparada.'}
      </Text>
    </View>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const [routeStack, setRouteStack] = useState([ROUTES.onboarding]);
  const [selections, setSelections] = useState({});
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [userProfile, setUserProfile] = useState({});
  const [socialAuthNotice, setSocialAuthNotice] = useState('');
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('apple');
  const [profileSetupComplete, setProfileSetupComplete] = useState(false);
  const [searchStatusBarBackground, setSearchStatusBarBackground] = useState('#FF8500');
  const [compactSearchNavigation, setCompactSearchNavigation] = useState(false);
  const [hideBottomNavigation, setHideBottomNavigation] = useState(false);
  const currentRoute = routeStack[routeStack.length - 1];
  const isPaymentFlowRoute = [
    ROUTES.payment,
    ROUTES.pix,
    ROUTES.delivery,
    ROUTES.summary,
  ].includes(currentRoute);
  const cartItemCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const cartTotalCents = cartItems.reduce(
    (total, item) => total + item.priceCents * item.quantity,
    0,
  );
  const cartTotal = `R$ ${(cartTotalCents / 100).toFixed(2).replace('.', ',')}`;
  const statusBarBackground = currentRoute === ROUTES.search
    ? searchStatusBarBackground
    : currentRoute === ROUTES.payment || currentRoute === ROUTES.delivery
      ? '#FF8500'
      : COLORS.white;

  useEffect(() => {
    let active = true;

    async function loadProfilePreferences() {
      try {
        const savedPreferences = await AsyncStorage.getItem(PROFILE_PREFERENCES_STORAGE_KEY);
        if (!active || !savedPreferences) return;

        const parsedPreferences = JSON.parse(savedPreferences);
        if (!parsedPreferences || typeof parsedPreferences !== 'object' || Array.isArray(parsedPreferences)) {
          throw new Error('As preferências salvas possuem um formato inválido.');
        }
        setSelections(parsedPreferences);
      } catch (error) {
        console.error('Não foi possível carregar as preferências alimentares.', error);
      } finally {
        if (active) setPreferencesLoaded(true);
      }
    }

    loadProfilePreferences();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    AsyncStorage.setItem(PROFILE_PREFERENCES_STORAGE_KEY, JSON.stringify(selections)).catch((error) => {
      console.error('Não foi possível salvar as preferências alimentares.', error);
    });
  }, [preferencesLoaded, selections]);

  function resetNavigation(route) {
    setRouteStack([route]);
  }

  async function switchAccount() {
    if (isFirebaseConfigured()) {
      await signOut(getFirebaseAuth());
    }

    setSocialAuthNotice('');
    setUserProfile({});
    setFirstName('');
    setSelectedAddress(null);
    setCartItems([]);
    setSelectedPaymentMethod('apple');
    setProfileSetupComplete(false);
    setSelections({});
    resetNavigation(ROUTES.onboarding);
  }

  useEffect(() => {
    if (!isFirebaseConfigured() || isSocialAuthDemoMode()) return undefined;

    let auth;
    try {
      auth = getFirebaseAuth();
    } catch (error) {
      console.error('Não foi possível iniciar o Firebase Authentication.', error);
      return undefined;
    }

    function applyAuthenticatedUser(authUser) {
      if (!authUser) return;

      const nameParts = (authUser.displayName || '').trim().split(/\s+/).filter(Boolean);
      const emailName = authUser.email?.split('@')[0] || '';
      const firstName = nameParts[0] || emailName || 'Usuário';
      const authProvider = authUser.providerData
        .map((provider) => provider.providerId)
        .find((providerId) => providerId === 'google.com' || providerId === 'facebook.com')
        ?.replace('.com', '');
      const profile = {
        ...(authUser.email ? { email: authUser.email } : {}),
        ...(authProvider ? { authProvider } : {}),
        firstName,
        lastName: nameParts.slice(1).join(' '),
        uid: authUser.uid,
      };

      setUserProfile(profile);
      setSocialAuthNotice('');
      setFirstName(firstName);
      setRouteStack([ROUTES.home]);
    }

    const unsubscribe = onAuthStateChanged(auth, applyAuthenticatedUser, (error) => {
      console.error('Não foi possível restaurar a sessão do Firebase.', error);
    });

    if (Platform.OS === 'web') {
      getRedirectResult(auth).then((result) => {
        if (result?.user) applyAuthenticatedUser(result.user);
      }).catch((error) => {
        console.error('Não foi possível concluir o login social.', error);
        const provider = error?.customData?.providerId === 'facebook.com'
          ? 'Facebook'
          : 'Google';
        setSocialAuthNotice(getSocialAuthErrorMessage(error, provider));
      });
    }

    return unsubscribe;
  }, []);

  function navigate(route) {
    setRouteStack((current) => [...current, route]);
  }

  function goBack() {
    setRouteStack((current) => {
      if (current.length > 1) return current.slice(0, -1);
      if (current[0] !== ROUTES.home && current[0] !== ROUTES.onboarding) {
        return [ROUTES.home];
      }
      return current;
    });
  }

  function addProductToCart(product) {
    const name = product.detailName || product.name;
    const image = product.detailImage || product.image;
    const priceCents = getProductPriceInCents(product);
    if (!name || !image || priceCents === null) return false;

    const restaurantName = product.restaurantName || product.seller || '';
    const id = `${restaurantName || 'home'}:${name}`
      .toLocaleLowerCase('pt-BR');
    setCartItems((current) => {
      const alreadyAdded = current.some((item) => item.id === id);
      if (alreadyAdded) {
        return current.map((item) => (
          item.id === id ? { ...item, quantity: item.quantity + 1 } : item
        ));
      }

      return [...current, {
        id,
        image,
        name,
        priceCents,
        quantity: 1,
        restaurantName,
      }];
    });
    return true;
  }

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (routeStack.length > 1) {
        goBack();
        return true;
      }
      if (currentRoute !== ROUTES.home && currentRoute !== ROUTES.onboarding) {
        resetNavigation(ROUTES.home);
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [currentRoute, routeStack]);

  if (currentRoute === ROUTES.onboarding) {
    return (
      <OnboardingScreen
        authNotice={socialAuthNotice}
        onComplete={(registration) => {
          setUserProfile(registration);
          setFirstName(registration.firstName);
          resetNavigation(registration.isDemo ? ROUTES.home : ROUTES.registrationComplete);
        }}
      />
    );
  }
  if (currentRoute === ROUTES.registrationComplete) {
    return (
      <RegistrationCompleteScreen
        onFinish={() => resetNavigation(ROUTES.home)}
      />
    );
  }

  const activeTab = currentRoute === ROUTES.notifications || currentRoute === ROUTES.address
    ? 'Pedidos'
    : Object.keys(TAB_ROUTES).find((tab) => TAB_ROUTES[tab] === currentRoute);

  return (
    <SafeAreaView
      edges={currentRoute === ROUTES.search ? [] : ['top']}
      style={[styles.safeArea, { backgroundColor: statusBarBackground }]}
    >
      <StatusBar
        barStyle={statusBarBackground === '#FF8500' ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        hidden={false}
        translucent
      />
      <View style={styles.mainContent}>
        {currentRoute === ROUTES.summary ? (
          <OrderSummaryScreen
            bottomInset={insets.bottom}
            items={cartItems}
            onBack={goBack}
            onFinishPayment={() => resetNavigation(ROUTES.delivery)}
            onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
          />
        ) : currentRoute === ROUTES.delivery ? (
          <DeliveryScreen
            bottomInset={insets.bottom}
            address={
              selectedAddress
                ? [selectedAddress.street, selectedAddress.number].filter(Boolean).join(', ')
                : 'Endereço não informado'
            }
            addressDetails={
              selectedAddress
                ? [
                    selectedAddress.complement,
                    selectedAddress.neighborhood,
                    [selectedAddress.city, selectedAddress.state].filter(Boolean).join(' - '),
                    selectedAddress.reference,
                  ].filter(Boolean).join(' • ')
                : ''
            }
            restaurantName={cartItems[0]?.restaurantName}
            itemCount={cartItemCount}
            onBack={goBack}
            onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
            onViewOrders={() => resetNavigation(ROUTES.orders)}
          />
        ) : currentRoute === ROUTES.payment ? (
          <PayScreen
            bottomInset={insets.bottom}
            itemCount={cartItemCount}
            onBack={goBack}
            onChoosePix={() => navigate(ROUTES.pix)}
            onFinishPayment={() => resetNavigation(ROUTES.delivery)}
            onOpenSummary={() => navigate(ROUTES.summary)}
            onSelectPaymentMethod={setSelectedPaymentMethod}
            onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
            selectedPaymentMethod={selectedPaymentMethod}
            total={cartTotal}
          />
        ) : currentRoute === ROUTES.pix ? (
          <PixScreen
            bottomInset={insets.bottom}
            onBack={goBack}
            onContinue={() => navigate(ROUTES.delivery)}
            onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
          />
        ) : currentRoute === ROUTES.notifications ? (
          <NotificationsScreen
            onBack={goBack}
            onConfigureAddress={() => navigate(ROUTES.address)}
            onConfigureProfile={() => navigate(ROUTES.preferences)}
          />
        ) : currentRoute === ROUTES.address ? (
          <View style={styles.addressSafeArea}>
            <AddressScreen
              completeLabel="Confirmar endereço"
              onBack={goBack}
              onComplete={(address) => {
                setSelectedAddress(address);
                setProfileSetupComplete(true);
                if (routeStack[routeStack.length - 2] === ROUTES.orders) {
                  navigate(ROUTES.payment);
                } else {
                  resetNavigation(ROUTES.home);
                }
              }}
            />
          </View>
        ) : currentRoute === ROUTES.search ? (
          <SearchScreen
            homeFoods={FOODS}
            onAddToCart={addProductToCart}
            onCompactNavigationChange={setCompactSearchNavigation}
            onStatusBarBackgroundChange={setSearchStatusBarBackground}
            onChickenInfoScreenChange={setHideBottomNavigation}
            profileSelections={selections}
          />
        ) : currentRoute === ROUTES.home ? (
          <HomeScreen
            deliveryAddress={
              selectedAddress
                ? [selectedAddress.street, selectedAddress.number].filter(Boolean).join(', ')
                : ''
            }
            firstName={firstName}
            onAddToCart={addProductToCart}
            onNotifications={() => navigate(ROUTES.notifications)}
            onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
            onChickenInfoScreenChange={setHideBottomNavigation}
            profileSetupComplete={profileSetupComplete}
            profileSelections={selections}
          />
        ) : currentRoute === ROUTES.preferences ? (
          <PreferencesScreen
            onBack={goBack}
            onContinue={() => {
              const previousRoute = routeStack[routeStack.length - 2];
              if (previousRoute === ROUTES.profile || previousRoute === ROUTES.notifications) {
                resetNavigation(previousRoute);
              } else {
                navigate(ROUTES.address);
              }
            }}
            continueLabel={
              [ROUTES.profile, ROUTES.notifications].includes(routeStack[routeStack.length - 2])
                ? 'Salvar preferências'
                : 'Continuar'
            }
            selections={selections}
            setSelections={setSelections}
          />
        ) : currentRoute === ROUTES.orders ? (
          <CartScreen
            items={cartItems}
            onBack={() => resetNavigation(ROUTES.home)}
            onContinueDelivery={() => navigate(ROUTES.address)}
            onItemsChange={setCartItems}
          />
        ) : currentRoute === ROUTES.profile ? (
          <ProfileScreen
            onEditPreferences={() => navigate(ROUTES.preferences)}
            onSwitchAccount={switchAccount}
            selections={selections}
            user={userProfile}
          />
        ) : (
          <PlaceholderScreen tab={currentRoute} />
        )}
      </View>
      {!hideBottomNavigation && !isPaymentFlowRoute && (
        <BottomNavigation
          activeTab={activeTab}
          bottomInset={insets.bottom}
          compact={compactSearchNavigation}
          onSelectTab={(tab) => resetNavigation(TAB_ROUTES[tab])}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const ensureLink = (rel, href, extra = {}) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = href;
      Object.entries(extra).forEach(([name, value]) => link.setAttribute(name, value));
    };

    ensureLink('manifest', './manifest.webmanifest');
    ensureLink('icon', './favicon.png', { type: 'image/png', sizes: '64x64' });
    ensureLink('apple-touch-icon', './icon-192.png', { sizes: '192x192' });

    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute(
        'content',
        'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, viewport-fit=cover',
      );
    }

    let themeColor = document.querySelector('meta[name="theme-color"]');
    if (!themeColor) {
      themeColor = document.createElement('meta');
      themeColor.name = 'theme-color';
      document.head.appendChild(themeColor);
    }
    themeColor.content = '#FF8500';

    let appleCapable = document.querySelector('meta[name="apple-mobile-web-app-capable"]');
    if (!appleCapable) {
      appleCapable = document.createElement('meta');
      appleCapable.name = 'apple-mobile-web-app-capable';
      document.head.appendChild(appleCapable);
    }
    appleCapable.content = 'yes';

    let appleStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (!appleStatusBar) {
      appleStatusBar = document.createElement('meta');
      appleStatusBar.name = 'apple-mobile-web-app-status-bar-style';
      document.head.appendChild(appleStatusBar);
    }
    appleStatusBar.content = 'default';

    if ('serviceWorker' in navigator) {
      const registerServiceWorker = () => {
        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((registration) => registration.update())
          .catch((error) => {
            console.error('Não foi possível atualizar a PWA do Oullin.', error);
          });
      };

      if (document.readyState === 'complete') {
        registerServiceWorker();
      } else {
        window.addEventListener('load', registerServiceWorker, { once: true });
      }
    }

    return undefined;
  }, []);

  return (
    <SafeAreaProvider>
      {Platform.OS === 'android' && <NavigationBar hidden style="dark" />}
      <View style={styles.appViewport}>
        <View style={Platform.OS === 'web' ? styles.webAppFrame : styles.nativeAppFrame}>
          <AppContent />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appViewport: {
    flex: 1,
    width: '100%',
  },
  webAppFrame: {
    backgroundColor: COLORS.white,
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  nativeAppFrame: {
    flex: 1,
    width: '100%',
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  mainContent: {
    flex: 1,
  },
  addressSafeArea: {
    flex: 1,
  },
  screen: {
    backgroundColor: COLORS.white,
    flex: 1,
  },
  backButton: {
    height: 54,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backArrow: {
    color: COLORS.amber,
    fontSize: 34,
    lineHeight: 38,
  },
  content: {
    paddingHorizontal: 32,
    paddingTop: 22,
    paddingBottom: 18,
  },
  question: {
    marginBottom: 26,
  },
  questionTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 25,
    marginBottom: 9,
  },
  fieldLabel: {
    color: COLORS.muted,
    fontSize: 10,
    marginBottom: 3,
  },
  dropdown: {
    borderColor: COLORS.border,
    borderRadius: 4,
    borderWidth: 1,
    overflow: 'hidden',
  },
  collapsedField: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 36,
    justifyContent: 'space-between',
    paddingHorizontal: 13,
  },
  collapsedText: {
    color: COLORS.muted,
    flex: 1,
    fontSize: 12,
    marginRight: 12,
  },
  selectedSummary: {
    color: COLORS.text,
  },
  searchRow: {
    alignItems: 'center',
    borderBottomColor: '#E7E7E7',
    borderBottomWidth: 1,
    flexDirection: 'row',
    height: 38,
    paddingLeft: 13,
  },
  searchInput: {
    color: COLORS.text,
    flex: 1,
    fontSize: 12,
    height: '100%',
    paddingVertical: 0,
  },
  chevronButton: {
    alignItems: 'center',
    height: 38,
    justifyContent: 'center',
    width: 40,
  },
  chevron: {
    height: 8,
    position: 'relative',
    width: 10,
  },
  chevronUp: {
    transform: [{ rotate: '180deg' }],
  },
  chevronArm: {
    backgroundColor: COLORS.muted,
    borderRadius: 0.75,
    height: 1.5,
    position: 'absolute',
    top: 2.5,
    width: 6,
  },
  chevronArmLeft: {
    left: 0,
    transform: [{ rotate: '45deg' }],
  },
  chevronArmRight: {
    right: 0,
    transform: [{ rotate: '-45deg' }],
  },
  optionsList: {
    maxHeight: 220,
  },
  optionRow: {
    alignItems: 'center',
    borderBottomColor: '#E7E7E7',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    minHeight: 39,
    paddingHorizontal: 12,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: COLORS.border,
    borderRadius: 4,
    borderWidth: 1,
    height: 16,
    justifyContent: 'center',
    marginRight: 9,
    width: 16,
  },
  checkboxChecked: {
    backgroundColor: COLORS.amber,
    borderColor: COLORS.amber,
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  optionText: {
    color: '#333333',
    flex: 1,
    fontSize: 12,
  },
  sensitivityGroup: {
    backgroundColor: '#F7F7F7',
    borderRadius: 8,
    marginBottom: 10,
    padding: 12,
  },
  sensitivityRestriction: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  sensitivityOption: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 34,
  },
  sensitivityOptionText: {
    color: '#333333',
    flex: 1,
    fontSize: 12,
  },
  sensitivityEmpty: {
    color: COLORS.muted,
    fontSize: 12,
    paddingVertical: 8,
  },
  radio: {
    borderRadius: 9,
    height: 18,
    width: 18,
  },
  radioChecked: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.amber,
  },
  radioDot: {
    backgroundColor: COLORS.amber,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  emptySearch: {
    color: COLORS.muted,
    fontSize: 12,
    padding: 14,
  },
  footer: {
    backgroundColor: COLORS.white,
    paddingBottom: 8,
  },
  continueButton: {
    alignItems: 'center',
    backgroundColor: COLORS.amber,
    borderRadius: 9,
    height: 47,
    justifyContent: 'center',
    marginBottom: 19,
    marginHorizontal: 13,
  },
  continueText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  placeholder: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  placeholderTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  placeholderDescription: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
    textAlign: 'center',
  },
});
