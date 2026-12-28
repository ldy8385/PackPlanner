import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { Text, Button, Surface, IconButton, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { KAKAO_API_KEY } from '../config/apiKeys';
import { Location } from '../types';
import { getSubAddress, isSameSpot } from '../utils/place';
import KakaoMap, { KakaoMapHandle } from './KakaoMap';

interface LocationSelectDrawerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: Location) => void;
  initialQuery?: string;
  /** 이미 고른 장소. 있으면 지도가 여기서 시작한다 */
  initialLocation?: Location | null;
}

const SEOUL = { latitude: 37.5665, longitude: 126.978 };

const LocationSelectDrawer: React.FC<LocationSelectDrawerProps> = ({
  visible,
  onClose,
  onSelect,
  initialQuery = '',
  initialLocation,
}) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const searchDebounceRef = useRef<NodeJS.Timeout>();

  // 지도 상태 (좌표는 ref로 관리 → 리렌더링 방지)
  const mapRef = useRef<KakaoMapHandle>(null);
  const mapLatRef = useRef(SEOUL.latitude);
  const mapLngRef = useRef(SEOUL.longitude);
  const [address, setAddress] = useState('');
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const addressDebounceRef = useRef<NodeJS.Timeout>();
  const addressRequestRef = useRef(0);
  // 검색해서 고른 장소와, 지도 가운데가 아직 그 장소인지
  const placeRef = useRef<Location | null>(null);
  const [isOnPlace, setIsOnPlace] = useState(false);

  // Reset state when drawer opens
  useEffect(() => {
    if (visible) {
      setSearchQuery(initialQuery);
      setSearchResults([]);
      setShowResults(false);
      setAddress('');
      setHasInteracted(false);
      placeRef.current = initialLocation || null;
      if (initialLocation) {
        showPlace(initialLocation);
      } else {
        mapLatRef.current = SEOUL.latitude;
        mapLngRef.current = SEOUL.longitude;
        setIsOnPlace(false);
      }
      if (initialQuery.length >= 2) {
        searchLocation(initialQuery);
        // 고른 장소가 있으면 목록이 지도를 가리지 않게 두고, 검색칸을 누를 때 보여 준다
        setShowResults(!initialLocation);
      }
    }
    return () => clearTimeout(searchDebounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const searchLocation = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    setSearchFailed(false);
    try {
      const response = await fetch(
        `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=10`,
        { headers: { Authorization: `KakaoAK ${KAKAO_API_KEY}` } },
      );
      const data = await response.json();
      // 요청이 거절되면 documents 없이 오류 내용만 온다
      if (!data.documents) throw new Error(data.message);
      setSearchResults(
        data.documents.map((place: any) => ({
          name: place.place_name,
          address: place.address_name,
          latitude: parseFloat(place.y),
          longitude: parseFloat(place.x),
          placeId: place.id,
        })),
      );
    } catch {
      setSearchResults([]);
      setSearchFailed(true);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // 글자를 직접 고쳤을 때만 찾는다. 결과를 골라 검색칸이 바뀔 때는 찾지 않는다.
  const handleChangeQuery = (text: string) => {
    setSearchQuery(text);
    clearTimeout(searchDebounceRef.current);
    if (text.length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    setShowResults(true);
    searchDebounceRef.current = setTimeout(() => searchLocation(text), 300);
  };

  // 역지오코딩
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    const request = ++addressRequestRef.current;
    setIsLoadingAddress(true);
    try {
      const response = await fetch(
        `https://dapi.kakao.com/v2/local/geo/coord2address.json?x=${lng}&y=${lat}`,
        { headers: { Authorization: `KakaoAK ${KAKAO_API_KEY}` } },
      );
      const data = await response.json();
      // 그사이 다른 곳을 골랐으면 늦게 온 주소로 덮지 않는다
      if (request !== addressRequestRef.current) return;
      if (data.documents && data.documents.length > 0) {
        const doc = data.documents[0];
        setAddress(doc.road_address?.address_name || doc.address?.address_name || '');
      } else {
        setAddress('');
      }
    } catch {
      if (request === addressRequestRef.current) setAddress('');
    } finally {
      if (request === addressRequestRef.current) setIsLoadingAddress(false);
    }
  }, []);

  const showPlace = useCallback((place: Location) => {
    if (addressDebounceRef.current) clearTimeout(addressDebounceRef.current);
    addressRequestRef.current++;
    mapLatRef.current = place.latitude;
    mapLngRef.current = place.longitude;
    setAddress(place.address || '');
    setIsLoadingAddress(false);
    setHasInteracted(true);
    setIsOnPlace(true);
  }, []);

  // 지도 이동 시
  const handleMapLocationChange = useCallback((lat: number, lng: number) => {
    if (placeRef.current && isSameSpot(placeRef.current, lat, lng)) {
      showPlace(placeRef.current);
      return;
    }
    setIsOnPlace(false);
    mapLatRef.current = lat;
    mapLngRef.current = lng;
    if (!hasInteracted) setHasInteracted(true);
    if (addressDebounceRef.current) clearTimeout(addressDebounceRef.current);
    addressDebounceRef.current = setTimeout(() => reverseGeocode(lat, lng), 500);
  }, [reverseGeocode, showPlace, hasInteracted]);

  // 검색 결과 선택 → 지도 이동
  const handleSelectResult = (location: Location) => {
    clearTimeout(searchDebounceRef.current);
    placeRef.current = location;
    showPlace(location);
    setShowResults(false);
    setSearchQuery(location.name);
    mapRef.current?.moveTo(location.latitude, location.longitude);
    Keyboard.dismiss();
  };

  const placeName = isOnPlace ? placeRef.current?.name : undefined;

  const handleConfirm = () => {
    const location: Location = {
      name: placeName || address || searchQuery || t('location.unknownLocation'),
      address: address || undefined,
      latitude: mapLatRef.current,
      longitude: mapLngRef.current,
    };
    onSelect(location);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Surface style={[styles.drawer, { backgroundColor: theme.colors.surface }]} elevation={5}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.outlineVariant }]}>
            <Text variant="titleLarge" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
              {t('location.selectLocation')}
            </Text>
            <IconButton icon="close" size={24} onPress={onClose} iconColor={theme.colors.onSurface} />
          </View>

          {/* Map + Search overlay */}
          <View style={styles.mapArea}>
            <KakaoMap
              ref={mapRef}
              latitude={(initialLocation || SEOUL).latitude}
              longitude={(initialLocation || SEOUL).longitude}
              height={0}
              interactive
              showCenterPin
              onLocationChange={handleMapLocationChange}
            />

            {/* Search bar overlay */}
            <View style={styles.searchOverlay}>
              <View style={[styles.searchBar, { backgroundColor: theme.colors.surface }]}>
                <Icon name="magnify" size={20} color={theme.colors.onSurfaceVariant} />
                <TextInput
                  style={[styles.searchInput, { color: theme.colors.onSurface }]}
                  placeholder={t('location.searchPlaceholder')}
                  placeholderTextColor={theme.colors.outline}
                  value={searchQuery}
                  onChangeText={handleChangeQuery}
                  onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
                  autoCapitalize="none"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => handleChangeQuery('')}>
                    <Icon name="close-circle" size={20} color={theme.colors.outline} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Dropdown results */}
              {showResults && (
                <View style={[styles.dropdown, { backgroundColor: theme.colors.surface }]}>
                  {isSearching ? (
                    <View style={styles.dropdownLoading}>
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    </View>
                  ) : searchResults.length > 0 ? (
                    <FlatList
                      data={searchResults}
                      keyExtractor={item => item.placeId || item.name}
                      keyboardShouldPersistTaps="handled"
                      style={styles.dropdownList}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={[styles.dropdownItem, {borderBottomColor: theme.colors.outlineVariant}]}
                          onPress={() => handleSelectResult(item)}>
                          <Icon name="map-marker" size={16} color={theme.colors.primary} />
                          <View style={styles.dropdownTextContainer}>
                            <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }} numberOfLines={1}>
                              {item.name}
                            </Text>
                            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                              {item.address}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    />
                  ) : (
                    <View style={styles.dropdownLoading}>
                      <Text variant="bodySmall" style={[styles.dropdownMessage, { color: theme.colors.onSurfaceVariant }]}>
                        {t(searchFailed ? 'location.searchFailed' : 'location.noResults')}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Address info + buttons */}
          <View style={[styles.bottomArea, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant }]}>
            <View style={styles.addressRow}>
              {isLoadingAddress ? (
                <>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
                    {t('location.loadingAddress')}
                  </Text>
                </>
              ) : hasInteracted ? (
                <>
                  <Icon name="map-marker" size={20} color={theme.colors.primary} />
                  <View style={styles.placeText}>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }} numberOfLines={2}>
                      {placeName || address || `${mapLatRef.current.toFixed(5)}, ${mapLngRef.current.toFixed(5)}`}
                    </Text>
                    {!!placeName && !!getSubAddress({ name: placeName, address }) && (
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                        {address}
                      </Text>
                    )}
                  </View>
                </>
              ) : (
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t('location.moveMapToSelect')}
                </Text>
              )}
            </View>
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={onClose}
                style={[styles.button, { borderColor: theme.colors.outline }]}
                textColor={theme.colors.onSurface}>
                {t('common.cancel')}
              </Button>
              <Button
                mode="contained"
                onPress={handleConfirm}
                style={styles.button}
                buttonColor={theme.colors.primary}
                disabled={!hasInteracted}>
                {t('location.select')}
              </Button>
            </View>
          </View>
        </Surface>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  drawer: {
    height: '90%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontWeight: '600',
  },
  mapArea: {
    flex: 1,
  },
  searchOverlay: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  dropdown: {
    marginTop: 6,
    borderRadius: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    maxHeight: 220,
    overflow: 'hidden',
  },
  dropdownList: {
    maxHeight: 220,
  },
  dropdownMessage: {
    textAlign: 'center',
  },
  dropdownLoading: {
    padding: 16,
    alignItems: 'center',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: undefined,
  },
  dropdownTextContainer: {
    flex: 1,
  },
  bottomArea: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: undefined,
  },
  placeText: {
    flex: 1,
    marginLeft: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 24,
    marginBottom: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    borderRadius: 12,
  },
});

export default LocationSelectDrawer;
