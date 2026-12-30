/**
 * src/components/KakaoMap.tsx 대신 쓴다. 구글 지도는 열쇠를 화면에 실어야 해서,
 * 웹에서는 열쇠가 없어도 되는 OpenStreetMap 을 Leaflet 으로 그린다. 받는 값과 하는 일은 같다.
 */
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native-web';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const PIN = L.divIcon({ html: '📍', className: 'map-pin', iconSize: [36, 36], iconAnchor: [18, 36] });

const KakaoMap = forwardRef(
  ({ latitude, longitude, height = 200, interactive = false, showCenterPin = false, onLocationChange }, ref) => {
    const box = useRef(null);
    const map = useRef(null);
    const onMove = useRef(onLocationChange);
    onMove.current = onLocationChange;

    useImperativeHandle(ref, () => ({ moveTo: (lat, lng) => map.current?.panTo([lat, lng]) }));

    useEffect(() => {
      let seen = [latitude, longitude];
      let isResizing = false;
      // 아래에서 올라오는 창 안에서는 크기가 나중에 정해지므로, 자리가 잡힌 다음 그린다
      const observer = new ResizeObserver(([{ contentRect }]) => {
        if (contentRect.width === 0 || contentRect.height === 0) {return;}
        if (map.current) {
          // 크기가 바뀌면 반 픽셀쯤 어긋나므로 보던 곳을 다시 가운데에 놓는다. 옮긴 것으로는 치지 않는다
          isResizing = true;
          map.current.invalidateSize({ pan: false });
          map.current.setView(seen, map.current.getZoom(), { animate: false });
          isResizing = false;
          return;
        }
        const leaflet = L.map(box.current, {
          center: seen,
          zoom: interactive ? 12 : 14,
          zoomControl: false,
          ...(!interactive && { dragging: false, touchZoom: false, doubleClickZoom: false, scrollWheelZoom: false, keyboard: false }),
        });
        leaflet.attributionControl.setPrefix(false);
        L.tileLayer(TILES, { maxZoom: 19, attribution: CREDIT }).addTo(leaflet);
        if (interactive) {L.control.zoom({ position: 'bottomright' }).addTo(leaflet);}
        if (!showCenterPin) {L.marker(seen, { icon: PIN, interactive: false }).addTo(leaflet);}
        leaflet.on('moveend', () => {
          if (isResizing) {return;}
          const { lat, lng } = leaflet.getCenter();
          seen = [lat, lng];
          onMove.current?.(lat, lng);
        });
        map.current = leaflet;
      });
      observer.observe(box.current);
      return () => {
        observer.disconnect();
        map.current?.remove();
        map.current = null;
      };
    }, [latitude, longitude, interactive, showCenterPin]);

    return (
      <View
        style={[styles.container, height ? { height } : styles.fill]}
        // 눌러서 크게 보는 작은 지도는 누름을 바깥 단추에 넘긴다
        pointerEvents={interactive ? 'auto' : 'none'}>
        <div ref={box} style={{ position: 'absolute', inset: 0 }} />
        {showCenterPin && <div className="map-pin map-center-pin">📍</div>}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: { width: '100%', overflow: 'hidden', borderRadius: 8, zIndex: 0 },
  fill: { flex: 1 },
});

export default KakaoMap;
