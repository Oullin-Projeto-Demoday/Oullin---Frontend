function getZoom(region) {
  const delta = Math.max(region.latitudeDelta || 0.008, region.longitudeDelta || 0.008);
  return Math.max(2, Math.min(19, Math.round(Math.log2(360 / delta))));
}

function safeJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => ({
    '<': '\\u003c',
    '>': '\\u003e',
    '&': '\\u0026',
    '\u2028': '\\u2028',
    '\u2029': '\\u2029',
  })[character]);
}

function makeFallbackMapUrl(region) {
  const margin = Math.max(
    0.003,
    Math.max(region.latitudeDelta || 0.008, region.longitudeDelta || 0.008) / 2,
  );
  const bounds = [
    region.longitude - margin,
    region.latitude - margin,
    region.longitude + margin,
    region.latitude + margin,
  ].join(',');
  const params = new URLSearchParams({
    bbox: bounds,
    layer: 'mapnik',
    marker: `${region.latitude},${region.longitude}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params}`;
}

export function createMapDocument(region, markers, native = false) {
  const initialCenter = safeJson([region.latitude, region.longitude]);
  const initialZoom = getZoom(region);
  const initialMarkers = safeJson(markers.map(({ coordinate, title, description }) => ({
    latitude: coordinate.latitude,
    longitude: coordinate.longitude,
    title: title || '',
    description: description || '',
  })));
  const notifyParent = native
    ? 'window.ReactNativeWebView.postMessage(JSON.stringify(message));'
    : "window.parent.postMessage(JSON.stringify(message), '*');";
  const fallbackMapUrl = safeJson(
    makeFallbackMapUrl(region).replace(/&/g, '&amp;'),
  );

  return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
    <style>
      html, body, #map { width: 100%; height: 100%; margin: 0; overflow: hidden; }
      #map { position: relative; background: #e8edf0; }
      #map-fallback { display: none; position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
      .map-fallback-only #map-fallback { display: block; }
      #map-fallback-message { display: none; position: absolute; z-index: 1; top: 8px; left: 8px; right: 8px; padding: 6px 8px; border-radius: 4px; background: rgba(255,255,255,.92); color: #333; font: 12px Arial,sans-serif; }
      .map-fallback-only #map-fallback-message { display: block; }
      .leaflet-control-attribution { font-size: 9px !important; }
    </style>
  </head>
  <body>
    <div id="map">
      <iframe id="map-fallback" title="Mapa OpenStreetMap" data-src=${fallbackMapUrl}></iframe>
      <div id="map-fallback-message">Mapa interativo indisponível. Exibindo mapa básico.</div>
    </div>
    <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      (function () {
        var fallback = document.getElementById('map-fallback');
        function showFallback() {
          document.body.classList.add('map-fallback-only');
          fallback.src = fallback.getAttribute('data-src');
        }

        if (!window.L) {
          showFallback();
          return;
        }

        var map = L.map('map', { zoomControl: true }).setView(${initialCenter}, ${initialZoom});
        var tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        tiles.on('tileerror', showFallback);

        function notify(message) {
          ${notifyParent}
        }

        var markers = ${initialMarkers};
        markers.forEach(function (item, index) {
          var marker = L.marker([item.latitude, item.longitude]).addTo(map);
          var label = [item.title, item.description].filter(Boolean).join(', ');
          if (label) {
            var popup = document.createElement('span');
            popup.textContent = label;
            marker.bindPopup(popup);
          }
          marker.on('click', function () {
            notify({ type: 'marker-press', index: index });
          });
        });

        map.on('moveend', function () {
          var center = map.getCenter();
          var bounds = map.getBounds();
          notify({
            type: 'region-change',
            latitude: center.lat,
            longitude: center.lng,
            latitudeDelta: Math.abs(bounds.getNorth() - bounds.getSouth()),
            longitudeDelta: Math.abs(bounds.getEast() - bounds.getWest()),
          });
        });

        window.__setMapRegion = function (nextRegion) {
          var center = map.getCenter();
          var delta = Math.max(nextRegion.latitudeDelta || 0.008, nextRegion.longitudeDelta || 0.008);
          var zoom = Math.max(2, Math.min(19, Math.round(Math.log2(360 / delta))));
          if (Math.abs(center.lat - nextRegion.latitude) > 0.00001
            || Math.abs(center.lng - nextRegion.longitude) > 0.00001
            || map.getZoom() !== zoom) {
            map.setView([nextRegion.latitude, nextRegion.longitude], zoom, { animate: true });
          }
        };

        window.addEventListener('message', function (event) {
          var message;
          try { message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data; }
          catch (_) { return; }
          if (message && message.type === 'set-region') window.__setMapRegion(message.region);
          if (message && message.type === 'invalidate-size') map.invalidateSize();
        });

        setTimeout(function () { map.invalidateSize(); }, 150);
      }());
    </script>
  </body>
</html>`;
}
