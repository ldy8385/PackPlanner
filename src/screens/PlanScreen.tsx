import React, {useState, useEffect, useMemo, useCallback} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Dimensions,
  Linking,
} from 'react-native';
import {
  Card,
  Text,
  Button,
  ProgressBar,
  Surface,
  useTheme,
  IconButton,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useTranslation} from 'react-i18next';
import {Plan, Gear, GearTemplate, PlanItem, PlanType, PLAN_MAX_PHOTOS} from '../types';
import {launchImageLibrary} from 'react-native-image-picker';
import FastImage from 'react-native-fast-image';
import GearSelectScreen from './GearSelectScreen';
import KakaoMap from '../components/KakaoMap';
import PlanChecklist from '../components/PlanChecklist';
import {OPENWEATHER_KEY} from '../config/apiKeys';
import {firestoreService} from '../utils/firestore';
import {countAllItems, formatWeight} from '../utils/gearHierarchy';
import {
  formatDate,
  formatDateRange,
  fromDateKey,
  getDday,
  sortPlansByDate,
  toDateKey,
} from '../utils/date';
import {getSubAddress} from '../utils/place';
import PlanShareImage from '../components/PlanShareImage';
import {useBackHandler} from '../hooks/useBackHandler';
import {useSharePlanImage} from '../hooks/useSharePlanImage';
import {useDialog} from '../contexts/DialogContext';
import {useAuth} from '../contexts/AuthContext';

interface DailyWeather {
  date: string;
  temp: number;
  tempMin: number;
  tempMax: number;
  description: string;
  icon: string;
  humidity: number;
}

const getWeatherIcon = (iconCode: string): string => {
  if (iconCode === 'unavailable') {
    return 'weather-cloudy';
  }
  const map: {[key: string]: string} = {
    '01d': 'weather-sunny',
    '01n': 'weather-night',
    '02d': 'weather-partly-cloudy',
    '02n': 'weather-night-partly-cloudy',
    '03d': 'weather-cloudy',
    '03n': 'weather-cloudy',
    '04d': 'weather-cloudy',
    '04n': 'weather-cloudy',
    '09d': 'weather-rainy',
    '09n': 'weather-rainy',
    '10d': 'weather-pouring',
    '10n': 'weather-pouring',
    '11d': 'weather-lightning',
    '11n': 'weather-lightning',
    '13d': 'weather-snowy',
    '13n': 'weather-snowy',
    '50d': 'weather-fog',
    '50n': 'weather-fog',
  };
  return map[iconCode] || 'weather-cloudy';
};

const getWeatherIconColor = (iconCode: string): string => {
  if (iconCode === 'unavailable') return '#BDBDBD';
  if (iconCode.startsWith('01')) return '#FFA726';
  if (iconCode.startsWith('02')) return '#FFB74D';
  if (iconCode.startsWith('03') || iconCode.startsWith('04')) return '#90A4AE';
  if (iconCode.startsWith('09') || iconCode.startsWith('10')) return '#42A5F5';
  if (iconCode.startsWith('11')) return '#7E57C2';
  if (iconCode.startsWith('13')) return '#B3E5FC';
  if (iconCode.startsWith('50')) return '#B0BEC5';
  return '#90A4AE';
};

interface PlanScreenProps {
  plans: Plan[];
  gears: Gear[];
  templates?: GearTemplate[];
  onUpdatePlans: (plans: Plan[]) => void;
  onDeletePlan: (plan: Plan) => void;
  onClosePlanDetail?: () => void;
  initialPlanId?: string | null;
  onEditPlan?: (plan: Plan) => void;
  onCreateNewPlan?: () => void;
}

const PlanScreen: React.FC<PlanScreenProps> = ({
  plans,
  gears,
  templates,
  onUpdatePlans,
  onDeletePlan,
  onClosePlanDetail,
  initialPlanId,
  onEditPlan,
  onCreateNewPlan,
}) => {
  const theme = useTheme();
  const {t, i18n} = useTranslation();
  const {showAlert, showConfirm} = useDialog();
  const {user} = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [showGearSelect, setShowGearSelect] = useState(false);
  const [showPastPlans, setShowPastPlans] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState<number | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [weatherData, setWeatherData] = useState<DailyWeather[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherStatus, setWeatherStatus] = useState<
    'available' | 'past' | 'tooFar' | 'noLocation' | 'error' | 'idle'
  >('idle');
  const weatherCacheRef = React.useRef<{
    key: string;
    data: DailyWeather[];
    status: 'available' | 'past' | 'tooFar' | 'noLocation' | 'error' | 'idle';
    timestamp: number;
  } | null>(null);
  const {viewShotRef, isGenerating, sharePlanAsImage} = useSharePlanImage();

  const fetchWeather = useCallback(
    async (plan: Plan) => {
      if (!plan.location) {
        setWeatherStatus('noLocation');
        setWeatherData([]);
        return;
      }

      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const planStart = new Date(plan.startDate);
      planStart.setHours(0, 0, 0, 0);
      const planEnd = new Date(plan.endDate);
      planEnd.setHours(0, 0, 0, 0);

      // 지난 일정인 경우
      if (planEnd < now) {
        setWeatherStatus('past');
        setWeatherData([]);
        return;
      }

      // 5일 이후 시작 일정인 경우
      const fiveDaysLater = new Date(now);
      fiveDaysLater.setDate(fiveDaysLater.getDate() + 5);
      if (planStart > fiveDaysLater) {
        setWeatherStatus('tooFar');
        setWeatherData([]);
        return;
      }

      // 캐시 확인 (위치+날짜 기준, 3시간 TTL)
      const cacheKey = `${plan.location.latitude},${plan.location.longitude},${planStart.toISOString()},${planEnd.toISOString()}`;
      const cache = weatherCacheRef.current;
      if (cache && cache.key === cacheKey && Date.now() - cache.timestamp < 3 * 60 * 60 * 1000) {
        setWeatherData(cache.data);
        setWeatherStatus(cache.status);
        return;
      }

      setWeatherLoading(true);
      setWeatherStatus('idle');

      try {
        const lang = i18n.language === 'ko' ? 'kr' : 'en';
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${plan.location.latitude}&lon=${plan.location.longitude}&appid=${OPENWEATHER_KEY}&units=metric&lang=${lang}`,
        );

        if (!response.ok) {
          throw new Error('Weather fetch failed');
        }

        const data = await response.json();

        // 3시간 간격 데이터를 일별로 그룹핑
        const dailyMap = new Map<string, any[]>();
        for (const item of data.list) {
          // dt_txt 는 UTC 라서 dt(초)로 기기 시간대의 날짜를 구한다
          const dateKey = toDateKey(new Date(item.dt * 1000));
          if (!dailyMap.has(dateKey)) {
            dailyMap.set(dateKey, []);
          }
          dailyMap.get(dateKey)!.push(item);
        }

        // 일정의 모든 날짜 생성
        const allDates: DailyWeather[] = [];
        const currentDate = new Date(planStart);

        while (currentDate <= planEnd) {
          const dateKey = toDateKey(currentDate);
          const items = dailyMap.get(dateKey);

          if (items) {
            // 날씨 데이터가 있는 경우
            const noonItem =
              items.find((i: any) => new Date(i.dt * 1000).getHours() === 12) ||
              items[Math.floor(items.length / 2)];
            const temps = items.map((i: any) => i.main.temp);
            allDates.push({
              date: dateKey,
              temp: Math.round(noonItem.main.temp),
              tempMin: Math.round(Math.min(...temps)),
              tempMax: Math.round(Math.max(...temps)),
              description: noonItem.weather[0].description,
              icon: noonItem.weather[0].icon,
              humidity: noonItem.main.humidity,
            });
          } else {
            // 5일 예보 범위를 벗어난 날짜는 unavailable 표시
            allDates.push({
              date: dateKey,
              temp: 0,
              tempMin: 0,
              tempMax: 0,
              description: t('plan.weatherUnavailableShort'),
              icon: 'unavailable',
              humidity: 0,
            });
          }

          currentDate.setDate(currentDate.getDate() + 1);
        }

        if (allDates.length > 0) {
          setWeatherData(allDates);
          setWeatherStatus('available');
          weatherCacheRef.current = { key: cacheKey, data: allDates, status: 'available', timestamp: Date.now() };
        } else {
          setWeatherStatus('tooFar');
          setWeatherData([]);
        }
      } catch {
        setWeatherStatus('error');
        setWeatherData([]);
      } finally {
        setWeatherLoading(false);
      }
    },
    [i18n.language, t],
  );

  useEffect(() => {
    if (selectedPlan) {
      fetchWeather(selectedPlan);
    } else {
      setWeatherData([]);
      setWeatherStatus('idle');
    }
  }, [selectedPlan, fetchWeather]);

  // 계획 필터링: 지난 계획 표시 여부에 따라
  const filteredPlans = useMemo(() => {
    const sorted = sortPlansByDate(plans);
    if (showPastPlans) {
      return sorted;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return sorted.filter(plan => {
      const planEnd = new Date(plan.endDate);
      planEnd.setHours(0, 0, 0, 0);
      return planEnd >= today;
    });
  }, [plans, showPastPlans]);

  useEffect(() => {
    if (initialPlanId) {
      const plan = plans.find(p => p.id === initialPlanId);
      if (plan) {
        setSelectedPlan(plan);
      }
    } else if (initialPlanId === null) {
      setSelectedPlan(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlanId]);

  const closeDetail = () => {
    setSelectedPlan(null);
    onClosePlanDetail?.();
  };

  useBackHandler(() => {
    if (selectedPlan) {
      closeDetail();
      return true;
    }
    return false;
  });

  const deletePlan = (plan: Plan) => {
    showConfirm({
      title: t('plan.deleteConfirmTitle'),
      message: t('plan.deleteConfirmMessage', {name: plan.name}),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: () => {
        onDeletePlan(plan);
        if (selectedPlan?.id === plan.id) {
          closeDetail();
        }
      },
    });
  };

  const toggleItemCheck = (planId: string, itemId: string) => {
    const updatedPlans = plans.map(plan => {
      if (plan.id === planId) {
        // 재귀적으로 모든 레벨의 아이템에서 체크 상태 토글
        const toggleInTree = (items: PlanItem[]): PlanItem[] => {
          return items.map(item => {
            if (item.id === itemId) {
              return {...item, isChecked: !item.isChecked};
            }
            if (item.children) {
              return {...item, children: toggleInTree(item.children)};
            }
            return item;
          });
        };

        return {
          ...plan,
          items: toggleInTree(plan.items),
        };
      }
      return plan;
    });
    onUpdatePlans(updatedPlans);

    if (selectedPlan && selectedPlan.id === planId) {
      const updatedPlan = updatedPlans.find(p => p.id === planId);
      if (updatedPlan) {
        setSelectedPlan(updatedPlan);
      }
    }
  };

  // 삭제 기능은 체크박스로 대첵되었으므로 현재 미사용
  // const removeItemFromPlan = (planId: string, itemId: string) => {
  //   const updatedPlans = plans.map(plan => {
  //     if (plan.id === planId) {
  //       const removeFromTree = (items: PlanItem[]): PlanItem[] => {
  //         return items
  //           .map(item => {
  //             if (item.id === itemId) {
  //               return null;
  //             }
  //             if (item.children) {
  //               const updatedChildren = removeFromTree(item.children);
  //               const filtered = updatedChildren.filter(
  //                 (i): i is PlanItem => i !== null,
  //               );
  //               if (filtered.length === 0) {
  //                 // eslint-disable-next-line @typescript-eslint/no-unused-vars
  //                 const {children: _, ...rest} = item;
  //                 return rest;
  //               }
  //               return {...item, children: filtered};
  //             }
  //             return item;
  //           })
  //           .filter((i): i is PlanItem => i !== null);
  //       };
  //
  //       return {
  //         ...plan,
  //         items: removeFromTree(plan.items),
  //       };
  //     }
  //     return plan;
  //   });
  //   onUpdatePlans(updatedPlans);
  //
  //   if (selectedPlan && selectedPlan.id === planId) {
  //     const updatedPlan = updatedPlans.find(p => p.id === planId);
  //     if (updatedPlan) {
  //       setSelectedPlan(updatedPlan);
  //     }
  //   }
  // };

  const handleSaveGears = (_gearIds: string[], items: PlanItem[]) => {
    if (!selectedPlan) return;
    const updatedPlan = {...selectedPlan, items};
    onUpdatePlans(plans.map(p => (p.id === updatedPlan.id ? updatedPlan : p)));
    setSelectedPlan(updatedPlan);
    setShowGearSelect(false);
  };

  const getPlanTypeIcon = (type: PlanType): string => {
    const iconMap: {[key: string]: string} = {
      [PlanType.AUTO_CAMPING]: 'car',
      [PlanType.MOTO_CAMPING]: 'motorbike',
      [PlanType.BIKE_CAMPING]: 'bicycle',
      [PlanType.BACKPACKING]: 'bag-personal',
    };
    return iconMap[type] || 'tent';
  };

  const handleEditPress = (plan: Plan) => {
    if (onEditPlan) {
      onEditPlan(plan);
    }
  };

  const renderPlanItem = ({item}: {item: Plan}) => {
    const stats = countAllItems(item.items);
    const checkedCount = stats.checked;
    const progress = stats.total > 0 ? checkedCount / stats.total : 0;
    const totalWeight = stats.weight;

    return (
      <Card
        style={styles.planCard}
        onPress={() => setSelectedPlan(item)}
        mode="elevated">
        <Card.Content>
          <View style={styles.planHeader}>
            <Surface style={styles.planTypeBadge} elevation={0}>
              <Icon
                name={getPlanTypeIcon(item.type)}
                size={16}
                color={theme.colors.secondary}
                style={styles.planTypeIcon}
              />
              <Text variant="labelMedium" style={styles.planTypeText}>
                {t(`planType.${item.type}`)}
              </Text>
            </Surface>
            <Surface style={styles.ddayBadge} elevation={0}>
              <Text variant="labelLarge" style={styles.ddayText}>
                {getDday(item.startDate)}
              </Text>
            </Surface>
          </View>

          <Text variant="titleLarge" style={styles.planName}>
            {item.name}
          </Text>
          <View style={styles.planDestination}>
            <Icon name="map-marker" size={16} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyMedium" style={styles.destinationText}>
              {item.destination}
            </Text>
          </View>
          <View style={styles.planDateRow}>
            <Icon name="calendar" size={14} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodySmall" style={styles.planDate}>
              {formatDateRange(item.startDate, item.endDate, i18n.language)}
            </Text>
          </View>

          <View style={styles.planStats}>
            <View style={styles.statItem}>
              <Text variant="titleMedium" style={styles.statValue}>
                {checkedCount}/{stats.total}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                {t('plan.ready')}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text variant="titleMedium" style={styles.statValue}>
                {totalWeight > 0 ? formatWeight(totalWeight) : '-'}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                {t('plan.weight')}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text variant="titleMedium" style={styles.statValue}>
                {stats.total}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                {t('plan.gearCount')}
              </Text>
            </View>
          </View>

          <View style={styles.progressContainer}>
            <ProgressBar
              progress={progress}
              color={theme.colors.secondary}
              style={styles.progressBar}
            />
          </View>
        </Card.Content>
      </Card>
    );
  };

  const handleExportToCalendar = () => {
    if (!selectedPlan) return;
    const start = new Date(selectedPlan.startDate);
    const end = new Date(selectedPlan.endDate);
    end.setDate(end.getDate() + 1); // 캘린더 종일 이벤트는 다음날 00:00까지
    const place = [selectedPlan.destination, getSubAddress(selectedPlan.location)]
      .filter(Boolean)
      .join(', ');
    const toCalendarDate = (d: Date) => toDateKey(d).replace(/-/g, '');
    const params = [
      'action=TEMPLATE',
      `text=${encodeURIComponent(selectedPlan.name)}`,
      `dates=${toCalendarDate(start)}/${toCalendarDate(end)}`,
      place ? `location=${encodeURIComponent(place)}` : '',
      selectedPlan.description ? `details=${encodeURIComponent(selectedPlan.description)}` : '',
    ].filter(Boolean).join('&');
    Linking.openURL(`https://calendar.google.com/calendar/render?${params}`);
  };

  const handleAddPhoto = () => {
    if (!selectedPlan || !user) return;
    const currentPhotos = selectedPlan.photos || [];
    if (currentPhotos.length >= PLAN_MAX_PHOTOS) {
      showAlert({
        title: t('plan.photos'),
        message: t('plan.photoLimitReached', { max: PLAN_MAX_PHOTOS }),
        icon: 'warning',
      });
      return;
    }
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.7, maxWidth: 1200, maxHeight: 1200, selectionLimit: 1 },
      async (response: any) => {
        if (response.assets && response.assets.length > 0) {
          const uri = response.assets[0].uri;
          if (!uri) return;
          setIsUploadingPhoto(true);
          try {
            const url = await firestoreService.uploadPlanPhoto(user.uid, selectedPlan.id, uri);
            const updatedPhotos = [...currentPhotos, url];
            const updatedPlan = { ...selectedPlan, photos: updatedPhotos };
            onUpdatePlans(plans.map(p => p.id === updatedPlan.id ? updatedPlan : p));
            setSelectedPlan(updatedPlan);
          } catch {
            showAlert({ title: t('common.error'), message: t('common.saveError'), icon: 'error' });
          } finally {
            setIsUploadingPhoto(false);
          }
        }
      },
    );
  };

  const handleDeletePhoto = (photoIndex: number) => {
    if (!selectedPlan || !user) return;
    showConfirm({
      title: t('plan.deletePhotoTitle'),
      message: t('plan.deletePhotoMessage'),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: async () => {
        const currentPhotos = [...(selectedPlan.photos || [])];
        const [removedUrl] = currentPhotos.splice(photoIndex, 1);
        const updatedPlan = { ...selectedPlan, photos: currentPhotos.length > 0 ? currentPhotos : undefined };
        onUpdatePlans(plans.map(p => p.id === updatedPlan.id ? updatedPlan : p));
        setSelectedPlan(updatedPlan);
        await firestoreService.deletePhotoByUrl(removedUrl);
      },
    });
  };

  const renderDetailView = () => {
    if (!selectedPlan) return null;

    return (
      <SafeAreaView
        style={[styles.container, {backgroundColor: theme.colors.background}]}>
        <Surface
          style={[styles.detailHeader, {backgroundColor: theme.colors.surface}]}
          elevation={0}>
          <View style={styles.detailHeaderTop}>
            <IconButton
              icon="arrow-left"
              iconColor={theme.colors.onSurface}
              onPress={closeDetail}
            />
            <Text
              variant="titleLarge"
              style={[styles.detailTitle, {color: theme.colors.onSurface}]}
              numberOfLines={1}>
              {selectedPlan.name}
            </Text>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <IconButton
                icon="calendar-export"
                iconColor={theme.colors.onSurface}
                size={22}
                onPress={handleExportToCalendar}
              />
              <IconButton
                icon="share-variant"
                iconColor={theme.colors.onSurface}
                size={22}
                onPress={() => sharePlanAsImage(selectedPlan)}
                disabled={isGenerating}
              />
              <IconButton
                icon="pencil"
                iconColor={theme.colors.onSurface}
                size={22}
                onPress={() => handleEditPress(selectedPlan)}
              />
            </View>
          </View>
        </Surface>

        <ScrollView
          contentContainerStyle={styles.detailContent}
          showsVerticalScrollIndicator={false}>
          <Surface
            style={[styles.detailCard, {backgroundColor: theme.colors.surface}]}
            elevation={0}>
            <View style={styles.detailInfoRow}>
              <Icon
                name="calendar-range-outline"
                size={20}
                color={theme.colors.primary}
              />
              <Text
                variant="bodyLarge"
                style={[styles.detailInfoText, {color: theme.colors.onSurface}]}>
                {formatDateRange(selectedPlan.startDate, selectedPlan.endDate, i18n.language)}
              </Text>
              <Icon
                name={getPlanTypeIcon(selectedPlan.type)}
                size={18}
                color={theme.colors.onSurfaceVariant}
              />
              <Text
                variant="bodyMedium"
                style={{color: theme.colors.onSurfaceVariant}}>
                {t(`planType.${selectedPlan.type}`)}
              </Text>
            </View>
            <View style={styles.detailInfoRow}>
              <Icon
                name="map-marker-outline"
                size={20}
                color={theme.colors.primary}
              />
              <View style={styles.detailPlace}>
                <Text
                  variant="bodyLarge"
                  style={[styles.detailPlaceName, {color: theme.colors.onSurface}]}>
                  {selectedPlan.destination}
                </Text>
                {!!getSubAddress(selectedPlan.location) && (
                  <Text
                    variant="bodySmall"
                    style={{color: theme.colors.onSurfaceVariant}}>
                    {getSubAddress(selectedPlan.location)}
                  </Text>
                )}
              </View>
            </View>
          </Surface>

          <PlanChecklist
            items={selectedPlan.items}
            onToggleCheck={itemId => toggleItemCheck(selectedPlan.id, itemId)}
            onManage={() => setShowGearSelect(true)}
          />

          {selectedPlan.location && (
            <Surface
              style={[styles.detailCard, {backgroundColor: theme.colors.surface}]}
              elevation={0}>
              <View style={styles.sectionHeader}>
                <Icon name="map-outline" size={20} color={theme.colors.primary} />
                <Text
                  variant="titleMedium"
                  style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                  {t('plan.map')}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.mapContainer, {borderColor: theme.colors.outlineVariant}]}
                activeOpacity={0.8}
                onPress={() => setShowFullMap(true)}>
                <KakaoMap
                  latitude={selectedPlan.location.latitude}
                  longitude={selectedPlan.location.longitude}
                  height={180}
                />
              </TouchableOpacity>
            </Surface>
          )}

          <Surface
            style={[styles.detailCard, {backgroundColor: theme.colors.surface}]}
            elevation={0}>
            <View style={styles.sectionHeader}>
              <Icon
                name="weather-partly-cloudy"
                size={20}
                color={theme.colors.primary}
              />
              <Text
                variant="titleMedium"
                style={[
                  styles.sectionTitle,
                  {color: theme.colors.onSurface},
                ]}>
                {t('plan.weather')}
              </Text>
            </View>

            {weatherLoading ? (
              <View style={styles.weatherMessage}>
                <ActivityIndicator
                  size="small"
                  color={theme.colors.primary}
                />
                <Text
                  variant="bodyMedium"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    marginLeft: 8,
                  }}>
                  {t('plan.weatherLoading')}
                </Text>
              </View>
            ) : weatherStatus === 'noLocation' ? (
              <View style={styles.weatherMessage}>
                <Icon
                  name="map-marker-off-outline"
                  size={18}
                  color={theme.colors.outline}
                />
                <Text
                  variant="bodyMedium"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    marginLeft: 8,
                    flex: 1,
                  }}>
                  {t('plan.weatherNoLocation')}
                </Text>
              </View>
            ) : weatherStatus === 'past' ? (
              <View style={styles.weatherMessage}>
                <Icon
                  name="calendar-remove-outline"
                  size={18}
                  color={theme.colors.outline}
                />
                <Text
                  variant="bodyMedium"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    marginLeft: 8,
                    flex: 1,
                  }}>
                  {t('plan.weatherPast')}
                </Text>
              </View>
            ) : weatherStatus === 'tooFar' ? (
              <View style={styles.weatherMessage}>
                <Icon
                  name="calendar-clock-outline"
                  size={18}
                  color={theme.colors.outline}
                />
                <Text
                  variant="bodyMedium"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    marginLeft: 8,
                    flex: 1,
                  }}>
                  {t('plan.weatherUnavailable')}
                </Text>
              </View>
            ) : weatherStatus === 'error' ? (
              <View style={styles.weatherMessage}>
                <Icon
                  name="alert-circle-outline"
                  size={18}
                  color={theme.colors.error}
                />
                <Text
                  variant="bodyMedium"
                  style={{color: theme.colors.error, marginLeft: 8, flex: 1}}>
                  {t('plan.weatherError')}
                </Text>
              </View>
            ) : weatherData.length > 0 ? (
              <View style={styles.weatherList}>
                {weatherData.map(day => {
                  const dayDate = fromDateKey(day.date);
                  const dayLabel = formatDate(dayDate, i18n.language, {
                    month: 'short',
                    day: 'numeric',
                    weekday: 'short',
                  });
                  const isUnavailable = day.icon === 'unavailable';
                  return (
                    <View
                      key={day.date}
                      style={[
                        styles.weatherDayRow,
                        {borderBottomColor: theme.colors.surfaceVariant},
                      ]}>
                      <Text
                        variant="bodyMedium"
                        style={[
                          styles.weatherDayLabel,
                          {color: theme.colors.onSurface},
                        ]}>
                        {dayLabel}
                      </Text>
                      <Icon
                        name={getWeatherIcon(day.icon)}
                        size={28}
                        color={getWeatherIconColor(day.icon)}
                      />
                      <View style={styles.weatherDayInfo}>
                        {isUnavailable ? (
                          <Text
                            variant="bodyMedium"
                            style={{
                              color: theme.colors.onSurfaceVariant,
                              fontWeight: '600',
                            }}>
                            {day.description}
                          </Text>
                        ) : (
                          <>
                            <Text
                              variant="bodyMedium"
                              style={{
                                color: theme.colors.onSurface,
                                fontWeight: '600',
                              }}>
                              {day.tempMax}° / {day.tempMin}°
                            </Text>
                            <Text
                              variant="bodySmall"
                              style={{color: theme.colors.onSurfaceVariant}}>
                              {day.description} · {t('plan.weatherHumidity')}{' '}
                              {day.humidity}%
                            </Text>
                          </>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </Surface>

          {selectedPlan.description ? (
            <Surface
              style={[styles.detailCard, {backgroundColor: theme.colors.surface}]}
              elevation={0}>
              <View style={styles.sectionHeader}>
                <Icon name="note-text" size={20} color={theme.colors.primary} />
                <Text
                  variant="titleMedium"
                  style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                  {t('plan.memo')}
                </Text>
              </View>
              <Text
                variant="bodyMedium"
                style={[styles.memoText, {color: theme.colors.onSurfaceVariant}]}>
                {selectedPlan.description}
              </Text>
            </Surface>
          ) : null}

          <Surface
            style={[styles.detailCard, {backgroundColor: theme.colors.surface}]}
            elevation={0}>
            <View style={styles.sectionHeader}>
              <Icon name="image-multiple" size={20} color={theme.colors.primary} />
              <Text
                variant="titleMedium"
                style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>
                {`${t('plan.photos')} (${(selectedPlan.photos || []).length}/${PLAN_MAX_PHOTOS})`}
              </Text>
              <TouchableOpacity
                onPress={handleAddPhoto}
                disabled={isUploadingPhoto}
                accessibilityRole="button"
                accessibilityLabel={t('plan.addPhoto')}
                style={[styles.addPhotoButton, {backgroundColor: theme.colors.primaryContainer}]}>
                {isUploadingPhoto ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : (
                  <Icon name="plus" size={20} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            </View>
            {(selectedPlan.photos || []).length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoScroll}>
                {(selectedPlan.photos || []).map((url, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.photoThumbnail}
                    activeOpacity={0.8}
                    onPress={() => setShowPhotoViewer(index)}>
                    <FastImage
                      source={{uri: url, priority: FastImage.priority.normal}}
                      style={styles.photoImage}
                      resizeMode={FastImage.resizeMode.cover}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : null}
          </Surface>

          <Button
            mode="outlined"
            textColor={theme.colors.error}
            style={[
              styles.deletePlanButton,
              {borderColor: theme.colors.errorContainer},
            ]}
            contentStyle={{height: 56}}
            onPress={() => deletePlan(selectedPlan)}>
            {t('plan.deletePlan')}
          </Button>
        </ScrollView>

        {/* Offscreen view for image capture */}
        <PlanShareImage plan={selectedPlan} viewShotRef={viewShotRef} />

        {/* Generating overlay */}
        {isGenerating && (
          <View style={styles.generatingOverlay}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text
              variant="bodyMedium"
              style={{color: theme.colors.onSurface, marginTop: 12}}>
              {t('plan.generatingImage')}
            </Text>
          </View>
        )}

        {/* Full screen map modal */}
        {selectedPlan.location && (
          <Modal
            visible={showFullMap}
            animationType="fade"
            transparent={false}
            onRequestClose={() => setShowFullMap(false)}>
            <View style={{flex: 1, backgroundColor: theme.colors.background}}>
              <Surface style={[styles.fullMapHeader, {backgroundColor: theme.colors.surface}]} elevation={1}>
                <IconButton
                  icon="close"
                  size={24}
                  onPress={() => setShowFullMap(false)}
                  iconColor={theme.colors.onSurface}
                />
                <Text variant="titleMedium" style={{color: theme.colors.onSurface, flex: 1}}>
                  {selectedPlan.location.name}
                </Text>
              </Surface>
              <KakaoMap
                latitude={selectedPlan.location.latitude}
                longitude={selectedPlan.location.longitude}
                height={Dimensions.get('window').height - 60}
                interactive
              />
            </View>
          </Modal>
        )}

        {/* Photo viewer modal */}
        {showPhotoViewer !== null && selectedPlan.photos && (
          <Modal
            visible={true}
            animationType="fade"
            transparent
            onRequestClose={() => setShowPhotoViewer(null)}>
            <View style={styles.photoViewerOverlay}>
              <View style={styles.photoViewerHeader}>
                <TouchableOpacity
                  style={styles.photoViewerButton}
                  onPress={() => setShowPhotoViewer(null)}>
                  <Icon name="close" size={26} color={theme.colors.onPrimary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.photoViewerButton}
                  onPress={() => {
                    const idx = showPhotoViewer;
                    setShowPhotoViewer(null);
                    if (idx !== null) handleDeletePhoto(idx);
                  }}>
                  <Icon name="delete-outline" size={26} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
              <FastImage
                source={{uri: selectedPlan.photos[showPhotoViewer]}}
                style={styles.photoViewerImage}
                resizeMode={FastImage.resizeMode.contain}
              />
            </View>
          </Modal>
        )}
      </SafeAreaView>
    );
  };

  if (showGearSelect && selectedPlan) {
    return (
      <GearSelectScreen
        gears={gears}
        selectedItems={selectedPlan.items}
        onSave={handleSaveGears}
        onCancel={() => setShowGearSelect(false)}
        templates={templates}
      />
    );
  }

  if (selectedPlan) {
    return renderDetailView();
  }

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: theme.colors.background}]}>
      <Surface
        style={[styles.header, {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant}]}
        elevation={0}>
        <View style={styles.headerContent}>
          <Text
            variant="headlineSmall"
            style={[styles.headerTitle, {color: theme.colors.onSurface}]}>
            {t('plan.title')}
          </Text>
          <TouchableOpacity
            style={styles.pastPlansToggle}
            onPress={() => setShowPastPlans(!showPastPlans)}
            activeOpacity={0.7}>
            <Icon
              name={
                showPastPlans ? 'checkbox-marked' : 'checkbox-blank-outline'
              }
              size={24}
              color={theme.colors.primary}
            />
            <Text
              variant="bodyMedium"
              style={[
                styles.pastPlansToggleText,
                {color: theme.colors.primary},
              ]}>
              {t('plan.showPastPlans')}
            </Text>
          </TouchableOpacity>
        </View>
      </Surface>

      <FlatList
        data={filteredPlans}
        keyExtractor={item => item.id}
        renderItem={renderPlanItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="tent" size={64} color={theme.colors.outlineVariant} />
            <Text
              variant="titleMedium"
              style={[
                styles.emptyStateText,
                {color: theme.colors.onSurfaceVariant},
              ]}>
              {showPastPlans
                ? t('plan.noPlansFound')
                : t('plan.noUpcomingPlans')}
            </Text>
            <Text
              variant="bodyMedium"
              style={[styles.emptyStateSubtext, {color: theme.colors.outline}]}>
              {t('plan.createPlanToStart')}
            </Text>
          </View>
        }
      />

      {/* FAB - 새 계획 추가 */}
      {onCreateNewPlan && (
        <Surface
          style={[styles.fab, {backgroundColor: theme.colors.primary, borderRadius: 16}]}
          elevation={4}>
          <TouchableOpacity
            style={styles.fabTouchable}
            onPress={onCreateNewPlan}
            activeOpacity={0.8}>
            <Icon
              name="plus"
              size={28}
              color={theme.colors.onPrimary}
            />
          </TouchableOpacity>
        </Surface>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: undefined,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontWeight: '700',
  },
  listContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  planCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  cardHeaderStrip: {
    height: 6,
    width: '100%',
  },
  cardContent: {
    padding: 16,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  planHeaderLeft: {
    flex: 1,
    marginRight: 8,
    gap: 8,
  },
  planTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  planTypeIcon: {
    marginRight: 0,
  },
  planTypeText: {
    fontWeight: '600',
  },
  ddayBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ddayText: {
    fontWeight: '700',
  },
  planName: {
    fontWeight: '700',
    marginBottom: 8,
  },
  planMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#ccc',
    marginHorizontal: 8,
  },
  planDestination: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  destinationText: {
    // color: '#49454F',
  },
  planDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 6,
  },
  planDate: {
    // color: '#79747E',
  },
  planStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  planStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statItemCompact: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontWeight: '600',
    // color: '#1C1B1F',
  },
  statLabel: {
    // color: '#49454F',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: '100%',
    // backgroundColor: '#E7E0EC',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  // Detail View Styles
  detailHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  detailHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
  },
  detailContent: {
    padding: 20,
    paddingBottom: 48,
    gap: 16,
  },
  detailCard: {
    padding: 16,
    borderRadius: 16,
  },
  detailInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32,
  },
  detailPlace: {
    flex: 1,
  },
  detailPlaceName: {
    fontWeight: '500',
  },
  detailInfoText: {
    flex: 1,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    flex: 1,
    fontWeight: '700',
  },
  mapContainer: {
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  memoText: {
    marginTop: 8,
    lineHeight: 22,
  },
  addPhotoButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deletePlanButton: {
    borderWidth: 1,
    borderRadius: 12,
  },
  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyStateText: {
    marginTop: 16,
    fontWeight: '700',
  },
  emptyStateSubtext: {
    marginTop: 8,
    textAlign: 'center',
  },
  // FAB
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabTouchable: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pastPlansToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  pastPlansToggleText: {
    fontWeight: '500',
  },
  generatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoScroll: {
    marginTop: 8,
  },
  photoThumbnail: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginRight: 8,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoViewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoViewerHeader: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  photoViewerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoViewerImage: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height * 0.7,
  },
  fullMapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
    height: 56,
  },
  // Weather styles
  weatherMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  weatherList: {
    gap: 0,
  },
  weatherDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  weatherDayLabel: {
    width: 80,
    fontWeight: '500',
  },
  weatherDayInfo: {
    flex: 1,
  },
});

export default PlanScreen;
