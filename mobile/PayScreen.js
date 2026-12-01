import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BottomNavigation from './BottomNavigation';

const ORANGE = '#FF8500';

const METHODS = [
  {
    id: 'apple',
    name: 'Apple Pay',
    detail: 'Pague com Apple',
    badge: 'Parcele seu pedido',
  },
  {
    id: 'nupay',
    name: 'NuPay',
    detail: 'Pague com o app do Nubank',
    mark: require('./assets/payment/nubank.png'),
    logoStyle: { width: 24, height: 15 },
  },
  {
    id: 'pix',
    name: 'Pix',
    detail: 'Aprovação automática',
    mark: require('./assets/payment/pix.png'),
    logoStyle: { width: 25, height: 25 },
  },
];

function PaymentMethod({ method, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.method, selected && styles.selectedMethod]}
    >
      <View style={styles.methodMark}>
        {method.id === 'apple' ? (
          <ApplePayMark />
        ) : (
          <Image
            accessible={false}
            resizeMode="contain"
            source={method.mark}
            style={method.logoStyle}
          />
        )}
      </View>
      <View style={styles.methodCopy}>
        <Text style={styles.methodName}>{method.name}</Text>
        <View style={styles.detailLine}>
          <Text style={styles.methodDetail}>{method.detail}</Text>
          {!!method.badge && <Text style={styles.badge}>{method.badge}</Text>}
        </View>
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected && <View style={styles.radioDot} />}
      </View>
    </Pressable>
  );
}

function ApplePayMark() {
  return (
    <View style={styles.applePayBadge}>
      <Image
        accessible={false}
        resizeMode="stretch"
        source={require('./assets/payment/apple-pay-badge.png')}
        style={styles.applePayBadgeFrame}
      />
      <View style={styles.applePayWordmark}>
        <Image
          accessible={false}
          resizeMode="contain"
          source={require('./assets/payment/apple-mark.png')}
          style={styles.appleMark}
        />
        <Image
          accessible={false}
          resizeMode="contain"
          source={require('./assets/payment/pay-wordmark.png')}
          style={styles.payWordmark}
        />
      </View>
    </View>
  );
}

function UtensilsIcon() {
  return (
    <View accessibilityLabel="Garfo e faca" style={styles.utensilsIcon}>
      <View style={styles.forkTines}>
        <View style={styles.forkTine} />
        <View style={styles.forkTine} />
        <View style={styles.forkTine} />
      </View>
      <View style={styles.forkNeck} />
      <View style={styles.forkHandle} />
      <View style={styles.knifeBlade} />
      <View style={styles.knifeHandle} />
    </View>
  );
}

export default function PayScreen({
  onBack,
  onFinishPayment,
  onSelectTab,
  onChoosePix,
  onOpenSummary,
  onSelectPaymentMethod,
  bottomInset = 0,
  selectedPaymentMethod = 'apple',
  itemCount = 2,
  total = 'R$69,97',
}) {
  const [selectedMethod, setSelectedMethod] = useState(selectedPaymentMethod);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor={ORANGE} barStyle="light-content" />
      {Platform.OS === 'web' && <View style={styles.webStatusBarSpace} />}
      <View style={styles.header}>
        <Pressable accessibilityLabel="Voltar" accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Pagamento</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.methods}>
          {METHODS.map((method) => (
            <PaymentMethod
              key={method.id}
              method={method}
              onPress={() => {
                setSelectedMethod(method.id);
                onSelectPaymentMethod?.(method.id);
                if (method.id === 'pix') onChoosePix?.();
              }}
              selected={selectedMethod === method.id}
            />
          ))}
          <Pressable accessibilityRole="button" style={styles.combineMethod}>
            <Image
              accessible={false}
              resizeMode="contain"
              source={require('./assets/payment/combine-payments.png')}
              style={styles.combineIcon}
            />
            <View style={styles.methodCopy}>
              <Text style={styles.methodName}>Combinar pagamentos</Text>
              <Text style={styles.methodDetail}>Escolha 2 formas de pagamento</Text>
            </View>
            <Text style={styles.newBadge}>Novo</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Abrir resumo do pedido" onPress={onOpenSummary} style={styles.summary}>
          <UtensilsIcon />
          <View style={styles.summaryCopy}>
            <Text style={styles.summaryTitle}>Resumo do pedido</Text>
            <Text style={styles.summaryItems}>
              {itemCount} {itemCount === 1 ? 'item' : 'itens'}
            </Text>
          </View>
          <Text style={styles.total}>{total}</Text>
          <Text style={styles.summaryChevron}>›</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.securityNote}>
          Versão demonstrativa: os meios de pagamento ainda não processam cobranças.
          {'\n'}Nenhuma cobrança real será feita nesta tela.
        </Text>
        <Pressable accessibilityRole="button" onPress={onFinishPayment} style={({ pressed }) => [styles.payButton, pressed && styles.pressed]}>
          <Text style={styles.check}>✓</Text>
          <Text style={styles.payButtonText}>Finalizar pagamento</Text>
        </Pressable>
      </View>
      <BottomNavigation
        activeTab="Pedidos"
        bottomInset={bottomInset}
        onSelectTab={onSelectTab}
        paymentLayout
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  webStatusBarSpace: { height: 54, backgroundColor: ORANGE },
  header: {
    height: 56,
    alignItems: 'center',
    flexDirection: 'row',
    backgroundColor: ORANGE,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
  },
  backButton: { width: 56, height: '100%', justifyContent: 'center', paddingLeft: 19 },
  backArrow: { color: '#FFFFFF', fontSize: 37, lineHeight: 40, fontWeight: '300' },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 56 },
  scrollContent: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 26 },
  methods: { paddingLeft: 20, paddingRight: 12, paddingTop: 58 },
  method: { height: 74, borderColor: '#EEEEEE', borderWidth: 1, borderRadius: 16, marginBottom: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center' },
  selectedMethod: { borderColor: '#222222', borderWidth: 1.5 },
  methodMark: { width: 24, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  applePayBadge: { width: 23, height: 15, alignItems: 'center', justifyContent: 'center' },
  applePayBadgeFrame: { position: 'absolute', width: 23, height: 15 },
  applePayWordmark: { alignItems: 'center', flexDirection: 'row' },
  appleMark: { width: 6, height: 8, marginRight: 1 },
  payWordmark: { width: 12, height: 7 },
  methodCopy: { flex: 1 },
  methodName: { color: '#171717', fontSize: 13, fontWeight: '700' },
  detailLine: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  methodDetail: { color: '#858585', fontSize: 12 },
  badge: { color: '#19A873', backgroundColor: '#E4F8EF', borderRadius: 5, fontSize: 7, fontWeight: '700', paddingHorizontal: 5, paddingVertical: 3, marginLeft: 8 },
  radio: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#ECECEC', alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderWidth: 3, borderColor: '#222222', backgroundColor: '#FFFFFF' },
  radioDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  combineMethod: { height: 74, borderColor: '#EEEEEE', borderWidth: 1, borderRadius: 16, marginTop: 0, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  combineIcon: { width: 21, height: 17, marginRight: 15 },
  newBadge: { position: 'absolute', top: 0, right: 0, color: '#333333', backgroundColor: '#F1F1F1', borderTopRightRadius: 16, borderBottomLeftRadius: 4, fontSize: 8, paddingHorizontal: 7, paddingVertical: 4 },
  chevron: { color: '#222222', fontSize: 24, paddingHorizontal: 3 },
  summary: { flexDirection: 'row', alignItems: 'center', paddingLeft: 43, paddingRight: 14, marginTop: 0, minHeight: 48 },
  utensilsIcon: { width: 19, height: 36, marginRight: 27, position: 'relative' },
  forkTines: { position: 'absolute', left: 1, top: 0, width: 8, height: 12, flexDirection: 'row', justifyContent: 'space-between' },
  forkTine: { width: 2, height: 11, backgroundColor: ORANGE, borderBottomLeftRadius: 1, borderBottomRightRadius: 1 },
  forkNeck: { position: 'absolute', left: 1, top: 8, width: 8, height: 6, backgroundColor: ORANGE, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  forkHandle: { position: 'absolute', left: 4, top: 13, width: 2, height: 22, backgroundColor: ORANGE, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  knifeBlade: { position: 'absolute', right: 1, top: 0, width: 5, height: 14, backgroundColor: ORANGE, borderTopRightRadius: 4, borderBottomLeftRadius: 2 },
  knifeHandle: { position: 'absolute', right: 2, top: 13, width: 3, height: 22, backgroundColor: ORANGE, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  summaryCopy: { flex: 1, alignItems: 'flex-start' },
  summaryTitle: { color: '#171717', fontSize: 14, fontWeight: '700' },
  summaryItems: { color: '#777777', fontSize: 12, marginTop: 3 },
  total: { color: '#111111', fontSize: 18, fontWeight: '700', marginLeft: 8 },
  summaryChevron: { color: '#222222', fontSize: 24, marginLeft: 34 },
  footer: { paddingLeft: 17, paddingRight: 19, paddingTop: 4, paddingBottom: 3 },
  securityNote: { color: '#888888', fontSize: 8, lineHeight: 11, marginBottom: 12 },
  payButton: { height: 38, borderRadius: 20, backgroundColor: '#FFB400', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  check: { color: '#09A847', fontSize: 22, position: 'absolute', left: 44, fontWeight: '700' },
  payButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
