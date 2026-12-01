import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { createMapDocument } from './addressMapDocument';

function MapMarker() {
  return null;
}

const AddressMap = forwardRef(function AddressMap(
  { children, initialRegion, onRegionChangeComplete, region, style },
  ref,
) {
  const webViewRef = useRef(null);
  const [mapError, setMapError] = useState(false);
  const mapRegion = region || initialRegion || {
    latitude: -23.5505,
    longitude: -46.6333,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };
  const startingRegion = useRef(mapRegion);
  const markers = useMemo(
    () => React.Children.toArray(children).map((child) => child.props),
    [children],
  );
  const source = useMemo(
    () => ({ html: createMapDocument(startingRegion.current, markers, true) }),
    [markers],
  );

  const sendRegion = useCallback((nextRegion) => {
    webViewRef.current?.injectJavaScript(
      `window.__setMapRegion && window.__setMapRegion(${JSON.stringify(nextRegion)}); true;`,
    );
  }, []);

  useImperativeHandle(ref, () => ({
    animateToRegion(nextRegion) {
      sendRegion(nextRegion);
    },
  }), [sendRegion]);

  useEffect(() => {
    if (region) sendRegion(region);
  }, [region, sendRegion]);

  const handleMessage = useCallback((event) => {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message?.type === 'region-change') {
      onRegionChangeComplete?.({
        latitude: message.latitude,
        longitude: message.longitude,
        latitudeDelta: message.latitudeDelta,
        longitudeDelta: message.longitudeDelta,
      });
    } else if (message?.type === 'marker-press') {
      markers[message.index]?.onPress?.();
    }
  }, [markers, onRegionChangeComplete]);

  return (
    <View
      accessibilityLabel="Mapa interativo OpenStreetMap"
      style={[{ flex: 1, overflow: 'hidden' }, style]}
    >
      <WebView
        ref={webViewRef}
        accessibilityLabel="Mapa interativo: arraste para mover e use os controles para aproximar"
        javaScriptEnabled
        onError={() => setMapError(true)}
        onLoadEnd={() => {
          setMapError(false);
          sendRegion(mapRegion);
        }}
        onMessage={handleMessage}
        originWhitelist={['*']}
        source={source}
        style={{ flex: 1 }}
      />
      {mapError && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 8,
            padding: 8,
            backgroundColor: '#ffffffee',
          }}
        >
          <Text>Não foi possível carregar o mapa. Confira sua conexão.</Text>
        </View>
      )}
    </View>
  );
});

AddressMap.Marker = MapMarker;

export default AddressMap;
