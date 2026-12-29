import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ActivityIndicator, FlatList, Keyboard, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Location } from '../types';
import { findAddress, searchPlaces } from '../utils/kakao';
import { getSubAddress, isSameSpot } from '../utils/place';
import BottomSheet from './BottomSheet';
import KakaoMap, { KakaoMapHandle } from './KakaoMap';
import SearchBox from './SearchBox';

interface LocationSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: Location) => void;
  initialQuery?: string;
  /** 이미 고른 장소. 있으면 지도가 여기서 시작한다 */
  initialLocation?: Location | null;
}

const SEOUL = { latitude: 37.5665, longitude: 126.978 };

const LocationSheet: React.FC<LocationSheetProps> = ({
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
  // 이름 칸에 직접 쓴 이름. 안 썼으면 null
  const [typedName, setTypedName] = useState<string | null>(null);

  // 이름도 주소도 없이 저장한 곳인지. 저장할 때 쓰던 언어로 적혀 있다
  const isUnknown = (name: string) => ['ko', 'en'].some(lng => name === t('location.unknownLocation', { lng }));

  // Reset state when drawer opens
  useEffect(() => {
    if (visible) {
      const query = isUnknown(initialQuery) ? '' : initialQuery;
      setSearchQuery(query);
      setSearchResults([]);
      setShowResults(false);
      setAddress('');
      setIsLoadingAddress(false);
      setHasInteracted(false);
      setTypedName(null);
      const place = initialLocation && isUnknown(initialLocation.name) ? { ...initialLocation, name: '' } : initialLocation;
      placeRef.current = place || null;
      if (place) {
        showPlace(place);
      } else {
        mapLatRef.current = SEOUL.latitude;
        mapLngRef.current = SEOUL.longitude;
        setIsOnPlace(false);
      }
      if (query.length >= 2) {
        searchLocation(query);
        // 고른 장소가 있으면 목록이 지도를 가리지 않게 두고, 검색칸을 누를 때 보여 준다
        setShowResults(!initialLocation);
      }
    }
    return () => {
      clearTimeout(searchDebounceRef.current);
      cancelAddress();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const searchLocation = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    setSearchFailed(false);
    const found = await searchPlaces(query);
    setSearchResults(found || []);
    setSearchFailed(!found);
    setIsSearching(false);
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

  // 그사이 다른 곳을 골랐을 때 늦게 온 주소로 덮지 않게 한다
  const cancelAddress = () => {
    clearTimeout(addressDebounceRef.current);
    addressRequestRef.current++;
  };

  // 역지오코딩
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    const request = ++addressRequestRef.current;
    const found = await findAddress(lat, lng);
    if (request !== addressRequestRef.current) return;
    setAddress(found);
    setIsLoadingAddress(false);
  }, []);

  const showPlace = useCallback((place: Location) => {
    cancelAddress();
    mapLatRef.current = place.latitude;
    mapLngRef.current = place.longitude;
    setAddress(place.address || '');
    setIsLoadingAddress(!place.address);
    if (!place.address) reverseGeocode(place.latitude, place.longitude);
    setHasInteracted(true);
    setIsOnPlace(true);
  }, [reverseGeocode]);

  // 지도 이동 시
  const handleMapLocationChange = useCallback((lat: number, lng: number) => {
    if (placeRef.current && isSameSpot(placeRef.current, lat, lng)) {
      showPlace(placeRef.current);
      return;
    }
    setIsOnPlace(false);
    mapLatRef.current = lat;
    mapLngRef.current = lng;
    setHasInteracted(true);
    // 검색칸에서 손을 떼게 해야 다시 누를 때 결과가 펼쳐진다
    Keyboard.dismiss();
    setShowResults(false);
    // 새 주소가 올 때까지 고를 수 없게 한다. 그대로 두면 옮기기 전 주소가 저장된다
    cancelAddress();
    setAddress('');
    setIsLoadingAddress(true);
    addressDebounceRef.current = setTimeout(() => reverseGeocode(lat, lng), 500);
  }, [reverseGeocode, showPlace]);

  // 검색 결과 선택 → 지도 이동
  const handleSelectResult = (location: Location) => {
    clearTimeout(searchDebounceRef.current);
    placeRef.current = location;
    setTypedName(null);
    showPlace(location);
    setShowResults(false);
    setSearchQuery(location.name);
    mapRef.current?.moveTo(location.latitude, location.longitude);
    Keyboard.dismiss();
  };

  const getFoundName = () => {
    if (isOnPlace && placeRef.current) {
      // 주소를 이름으로 쓰는 곳은 이름 칸을 비워 둔다
      return placeRef.current.name === address ? '' : placeRef.current.name;
    }
    // 주소도 없는 해외 같은 곳은 검색한 말을 이름으로 본다
    return hasInteracted && !isLoadingAddress && !address ? searchQuery : '';
  };
  const name = typedName ?? getFoundName();

  const handleConfirm = () => {
    const location: Location = {
      name: name.trim() || address || t('location.unknownLocation'),
      address: address || undefined,
      latitude: mapLatRef.current,
      longitude: mapLngRef.current,
    };
    onSelect(location);
  };

  return (
    <BottomSheet
      visible={visible}
      title={t('location.selectLocation')}
      tall
      onClose={onClose}
      footer={
        <>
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
                <Text variant="bodyMedium" style={[styles.address, { color: theme.colors.onSurface }]} numberOfLines={2}>
                  {address || `${mapLatRef.current.toFixed(5)}, ${mapLngRef.current.toFixed(5)}`}
                </Text>
              </>
            ) : (
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {t('location.moveMapToSelect')}
              </Text>
            )}
          </View>
          {/* 검색 결과를 볼 때는 자리를 내준다 */}
          {!showResults && (
            <TextInput
              mode="outlined"
              dense
              placeholder={t('location.placeName')}
              placeholderTextColor={theme.colors.outline}
              accessibilityLabel={t('location.placeName')}
              value={name}
              onChangeText={setTypedName}
              style={[styles.name, { backgroundColor: theme.colors.surface }]}
              outlineColor={theme.colors.outlineVariant}
              outlineStyle={styles.nameOutline}
            />
          )}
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
              disabled={!hasInteracted || isLoadingAddress}>
              {t('location.select')}
            </Button>
          </View>
        </>
      }>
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

        <View style={styles.searchOverlay}>
          <SearchBox
            style={[styles.floating, { backgroundColor: theme.colors.surface }]}
            placeholder={t('location.searchPlaceholder')}
            value={searchQuery}
            onChange={handleChangeQuery}
            onFocus={() => {
              if (searchResults.length > 0) setShowResults(true);
            }}
          />

          {/* Dropdown results */}
          {showResults && (
            <View style={[styles.dropdown, styles.floating, { backgroundColor: theme.colors.surface }]}>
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
                        {!!getSubAddress(item) && (
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                            {item.address}
                          </Text>
                        )}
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
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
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
  // 지도 위에 떠 보이게 한다
  floating: {
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  dropdown: {
    marginTop: 6,
    borderRadius: 14,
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
  },
  dropdownTextContainer: {
    flex: 1,
  },
  address: {
    flex: 1,
    marginLeft: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 24,
    marginBottom: 12,
  },
  name: {
    marginBottom: 14,
  },
  nameOutline: {
    borderRadius: 12,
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

export default LocationSheet;
