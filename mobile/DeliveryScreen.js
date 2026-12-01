import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BottomNavigation from './BottomNavigation';

const ORANGE = '#FF8500';
const BLUE = '#124F8C';

function MapIllustration() {
  return (
    <View accessibilityLabel="Mapa ilustrativo da região de entrega" style={styles.map}>
      <View style={styles.parkOne} />
      <View style={styles.parkTwo} />
      <View style={[styles.road, styles.roadOne]} />
      <View style={[styles.road, styles.roadTwo]} />
      <View style={[styles.road, styles.roadThree]} />
      <View style={[styles.road, styles.roadFour]} />
      <View style={[styles.road, styles.roadFive]} />
      <View style={[styles.road, styles.roadSix]} />
      <View style={[styles.road, styles.roadSeven]} />
      <Text style={[styles.mapLabel, { top: 15, left: '16%' }]}>Vila Yara</Text>
      <Text style={[styles.mapLabel, { top: 62, left: '60%' }]}>Osasco</Text>
      <View style={styles.mapPin}><Text style={styles.pinText}>●</Text></View>
    </View>
  );
}

export default function DeliveryScreen({
  onBack,
  onSelectTab,
  onViewOrders,
  bottomInset = 0,
  address = 'Endereço não informado',
  addressDetails = '',
  restaurantName = 'Nome do vendedor',
  itemCount = 0,
}) {
  const addressLines = addressDetails.split(' • ').filter(Boolean);

  return (
    <SafeAreaView style={[styles.safeArea, Platform.OS === 'web' && styles.webSafeArea]}>
      <StatusBar backgroundColor={ORANGE} barStyle="light-content" />
      {Platform.OS === 'web' && (
        <View style={styles.webStatusBarSpace}>
          <Text style={styles.webStatusTime}>
            {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false })}
          </Text>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.webStatusIcons}>
            <View style={styles.signalBars}>
              {[4, 6, 8, 10].map((height, index) => (
                <View key={height} style={[styles.signalBar, { height }, index < 3 && styles.signalBarGap]} />
              ))}
            </View>
            <View style={styles.wifiIcon}>
              <View style={styles.wifiArc} />
              <View style={styles.wifiDot} />
            </View>
            <View style={styles.batteryIcon}>
              <View style={styles.batteryFill} />
              <View style={styles.batteryTip} />
            </View>
          </View>
        </View>
      )}
      <View style={styles.header}>
        <Pressable accessibilityLabel="Voltar" accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Tempo de entrega</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.main}>
        <View style={styles.mapArea}>
          <MapIllustration />
          <View style={styles.confirmationCard}>
            <Text style={styles.confirmationTitle}>Pedido confirmado, logo seus itens serão separados</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressSegment, styles.progressSegmentActive]} />
              <View style={[styles.progressSegment, styles.progressSegmentLong]} />
              <View style={[styles.progressSegment, styles.progressSegmentShort]} />
              <View style={[styles.progressSegment, styles.progressSegmentShort]} />
            </View>
            <View style={styles.etaRow}>
              <Text style={styles.etaLabel}>Previsão de entrega: </Text>
              <Text style={styles.etaTime}>20:00 - 20:30</Text>
            </View>
          </View>
        </View>

        <View style={styles.promoBanner}>
          <Image source={require('./assets/delivery-koala-gift.png')} resizeMode="contain" style={styles.mascot} />
          <View style={styles.promoCopy}>
            <Text style={styles.promoText}>Novos itens adicionados</Text>
            <Pressable accessibilityRole="button" onPress={onViewOrders} style={styles.ordersButton}>
              <Text style={styles.ordersButtonText}>Ver pedidos</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.details}>
          <Text style={styles.sectionTitle}>Endereço de entrega</Text>
          <View style={styles.addressRow}>
            <View style={styles.locationBadge}>
              <Image
                accessible={false}
                resizeMode="contain"
                source={require('./assets/delivery/location-pin.png')}
                style={styles.locationIcon}
              />
            </View>
            <View style={styles.addressCopy}>
              <Text style={styles.addressTitle}>{address}</Text>
              {addressLines.map((line) => (
                <Text key={line} style={styles.addressLine}>{line}</Text>
              ))}
            </View>
          </View>

          <View style={styles.orderHeading}>
            <Text style={styles.sectionTitle}>Detalhes do pedido</Text>
            <Text style={styles.chevron}>›</Text>
          </View>
          <View style={styles.detailRow}>
            <Image
              accessible={false}
              resizeMode="contain"
              source={require('./assets/delivery/vendor.png')}
              style={styles.orderIcon}
            />
            <View style={styles.detailCopy}>
              <Text style={styles.detailTitle}>{restaurantName}</Text>
              <Text style={styles.detailSubtitle}>
                Pedido Nº 3649 / {itemCount} {itemCount === 1 ? 'item' : 'itens'}
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Image
              accessible={false}
              resizeMode="contain"
              source={require('./assets/delivery/payment.png')}
              style={styles.orderIcon}
            />
            <View style={styles.detailCopy}>
              <Text style={styles.detailTitle}>Pagamento na entrega / Dinheiro</Text>
              <Text style={styles.detailSubtitle}>Troco para R$ 50,00</Text>
            </View>
          </View>
        </View>
      </View>
      <BottomNavigation
        activeTab="Pedidos"
        bottomInset={bottomInset}
        deliveryLayout
        onSelectTab={onSelectTab}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  webSafeArea: { width: '100vw', overflow: 'hidden' },
  webStatusBarSpace: { height: 54, backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 46, paddingRight: 22 },
  webStatusTime: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  webStatusIcons: { flexDirection: 'row', alignItems: 'center' },
  signalBars: { height: 12, flexDirection: 'row', alignItems: 'flex-end', marginRight: 5 },
  signalBar: { width: 2, backgroundColor: '#FFFFFF', borderTopLeftRadius: 1, borderTopRightRadius: 1 },
  signalBarGap: { marginRight: 2 },
  wifiIcon: { width: 15, height: 12, alignItems: 'center', justifyContent: 'flex-end', marginRight: 5, position: 'relative' },
  wifiArc: { position: 'absolute', top: -1, width: 14, height: 14, borderTopWidth: 2, borderLeftWidth: 2, borderRightWidth: 2, borderColor: '#FFFFFF', borderBottomColor: 'transparent', borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  wifiDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' },
  batteryIcon: { width: 22, height: 11, borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 2, justifyContent: 'center', padding: 1, position: 'relative' },
  batteryFill: { height: 6, width: 15, backgroundColor: '#FFFFFF', borderRadius: 1 },
  batteryTip: { position: 'absolute', right: -3, top: 2, width: 2, height: 5, backgroundColor: '#FFFFFF', borderTopRightRadius: 1, borderBottomRightRadius: 1 },
  header: { height: 56, alignItems: 'center', flexDirection: 'row', backgroundColor: ORANGE, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, overflow: 'hidden' },
  backButton: { width: 56, height: '100%', justifyContent: 'center', paddingLeft: 32 },
  backArrow: { color: '#FFFFFF', fontSize: 37, lineHeight: 40, fontWeight: '300' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 56 },
  main: { flex: 1 },
  mapArea: { height: '36.6%', minHeight: 180, position: 'relative' },
  map: { flex: 1, overflow: 'hidden', backgroundColor: '#E7F2E9' },
  parkOne: { position: 'absolute', width: 120, height: 85, left: -25, top: 8, backgroundColor: '#CBE8CF', borderRadius: 24, transform: [{ rotate: '-18deg' }] },
  parkTwo: { position: 'absolute', width: 140, height: 90, right: -28, bottom: -15, backgroundColor: '#D0EBCF', borderRadius: 30, transform: [{ rotate: '17deg' }] },
  road: { position: 'absolute', height: 5, backgroundColor: '#FFFFFF', borderColor: '#D7DED4', borderTopWidth: 1, borderBottomWidth: 1 },
  roadOne: { width: '120%', left: '-8%', top: 25, transform: [{ rotate: '18deg' }] },
  roadTwo: { width: '120%', left: '-8%', top: 77, transform: [{ rotate: '-12deg' }] },
  roadThree: { width: '120%', left: '-8%', top: 134, transform: [{ rotate: '8deg' }] },
  roadFour: { width: 230, left: 12, top: 65, transform: [{ rotate: '74deg' }] },
  roadFive: { width: 240, right: -38, top: 76, transform: [{ rotate: '-66deg' }] },
  roadSix: { width: 210, left: -35, top: 178, transform: [{ rotate: '-26deg' }] },
  roadSeven: { width: 180, right: -50, top: 20, transform: [{ rotate: '56deg' }] },
  mapLabel: { position: 'absolute', color: '#859184', fontSize: 7 },
  mapPin: { position: 'absolute', top: '43%', left: '52%', width: 19, height: 19, borderRadius: 10, backgroundColor: ORANGE, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  pinText: { color: '#FFFFFF', fontSize: 7 },
  confirmationCard: { position: 'absolute', top: 8, left: 32, right: 35, backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 26, paddingTop: 20, paddingBottom: 18, elevation: 3, shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  confirmationTitle: { color: '#141414', fontSize: 18, fontWeight: '700', lineHeight: 24 },
  progressTrack: { height: 2, flexDirection: 'row', columnGap: 3, marginTop: 32, marginBottom: 13 },
  progressSegment: { height: 2, backgroundColor: '#D8D8D8' },
  progressSegmentActive: { flex: 20, backgroundColor: '#25B76A' },
  progressSegmentLong: { flex: 38 },
  progressSegmentShort: { flex: 21 },
  etaRow: { flexDirection: 'row', alignItems: 'center' },
  etaLabel: { color: '#8A8A8A', fontSize: 12 },
  etaTime: { color: '#222222', fontSize: 12, fontWeight: '700' },
  promoBanner: { height: 95, backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  mascot: { position: 'absolute', left: 47, width: 60, height: 60, transform: [{ translateY: -1 }] },
  promoCopy: { alignItems: 'center' },
  promoText: { color: '#191919', fontSize: 12, marginBottom: 14 },
  ordersButton: { width: 158, height: 30, backgroundColor: BLUE, borderRadius: 16, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: 13 }, { translateY: 3 }] },
  ordersButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  details: { flex: 1, paddingHorizontal: 20, paddingTop: 30 },
  sectionTitle: { color: '#161616', fontSize: 18, lineHeight: 22, fontWeight: '700' },
  addressRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 38 },
  locationBadge: { width: 36, height: 30, borderRadius: 15, backgroundColor: '#E2E2E2', alignItems: 'center', justifyContent: 'center', marginRight: 17, transform: [{ translateY: 2 }] },
  locationIcon: { width: 21, height: 21 },
  addressCopy: { flex: 1, alignItems: 'flex-start', paddingTop: 4 },
  addressTitle: { color: '#222222', fontSize: 15, lineHeight: 18, fontWeight: '700', marginBottom: 12, textAlign: 'left' },
  addressLine: { color: '#777777', fontSize: 12, lineHeight: 18, marginBottom: 4, textAlign: 'left' },
  orderHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  chevron: { color: '#222222', fontSize: 25, lineHeight: 31 },
  detailRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center' },
  orderIcon: { width: 54, height: 53, marginRight: 14 },
  detailCopy: { flex: 1 },
  detailTitle: { color: '#222222', fontSize: 12, lineHeight: 15, fontWeight: '700', marginBottom: 3 },
  detailSubtitle: { color: '#777777', fontSize: 12, lineHeight: 15 },
});
