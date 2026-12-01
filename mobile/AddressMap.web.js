import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { View } from 'react-native';
import { createMapDocument } from './addressMapDocument';

function MapMarker() {
  return null;
}

const AddressMap = forwardRef(function AddressMap(
  { children, initialRegion, onRegionChangeComplete, region, style },
  ref,
) {
  const iframeRef = useRef(null);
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
  const srcDoc = useMemo(
    () => createMapDocument(startingRegion.current, markers),
    [markers],
  );

  const sendRegion = useCallback((nextRegion) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'set-region', region: nextRegion }),
      '*',
    );
  }, []);

  useImperativeHandle(ref, () => ({
    animateToRegion(nextRegion) {
      sendRegion(nextRegion);
    },
  }), [sendRegion]);

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      let message;
      try {
        message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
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
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [markers, onRegionChangeComplete]);

  return (
    <View accessibilityLabel="Mapa interativo OpenStreetMap" style={[{ flex: 1, overflow: 'hidden' }, style]}>
      <iframe
        ref={iframeRef}
        aria-label="Mapa interativo: arraste para mover e use os controles para aproximar"
        loading="eager"
        onLoad={() => sendRegion(mapRegion)}
        referrerPolicy="strict-origin-when-cross-origin"
        srcDoc={srcDoc}
        style={{ border: 0, display: 'block', height: '100%', width: '100%' }}
        title="Mapa interativo OpenStreetMap"
      />
    </View>
  );
});

AddressMap.Marker = MapMarker;

export default AddressMap;
