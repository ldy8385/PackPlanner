import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { useWeather, WeatherStatus } from '../hooks/useWeather';
import { formatDate, fromDateKey } from '../utils/date';

// OpenWeather 아이콘 번호의 앞 두 자리별 그림과 색
const WEATHER_ICONS: Record<string, [string, string]> = {
  '01': ['weather-sunny', '#FFA726'],
  '02': ['weather-partly-cloudy', '#FFB74D'],
  '03': ['weather-cloudy', '#90A4AE'],
  '04': ['weather-cloudy', '#90A4AE'],
  '09': ['weather-rainy', '#42A5F5'],
  '10': ['weather-pouring', '#42A5F5'],
  '11': ['weather-lightning', '#7E57C2'],
  '13': ['weather-snowy', '#4FC3F7'],
  '50': ['weather-fog', '#90A4AE'],
};

const MESSAGES: Partial<Record<WeatherStatus, [string, string]>> = {
  loading: ['weather-partly-cloudy', 'plan.weatherLoading'],
  noLocation: ['map-marker-off-outline', 'plan.weatherNoLocation'],
  past: ['calendar-remove-outline', 'plan.weatherPast'],
  tooFar: ['calendar-clock-outline', 'plan.weatherUnavailable'],
  error: ['alert-circle-outline', 'plan.weatherError'],
};

/** 캠핑 날짜마다 최저, 최고 기온을 보여 준다. 예보가 없으면 까닭을 적는다. */
const TripWeather: React.FC<{ plan: Plan }> = ({ plan }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { status, days } = useWeather(plan);
  const message = MESSAGES[status];

  if (message) {
    return (
      <View style={[styles.message, { backgroundColor: colors.surfaceVariant }]}>
        {status === 'loading' ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Icon name={message[0]} size={20} color={colors.onSurfaceVariant} />
        )}
        <Text variant="bodyMedium" style={[styles.messageText, { color: colors.onSurfaceVariant }]}>
          {t(message[1])}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.days}>
      {days.map(({ date, forecast }) => {
        const [icon, color] = WEATHER_ICONS[forecast?.icon.slice(0, 2) || ''] || ['calendar-clock-outline', colors.outline];
        return (
          <View key={date} style={[styles.day, { backgroundColor: colors.surfaceVariant }]}>
            <Icon name={icon} size={28} color={color} />
            <View style={styles.info}>
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {formatDate(fromDateKey(date), i18n.language, { day: 'numeric', weekday: 'short' })}
              </Text>
              {forecast ? (
                <>
                  <Text variant="titleMedium" style={{ color: colors.onSurface }}>
                    {t('plan.temperature', { min: forecast.min, max: forecast.max })}
                  </Text>
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                    {forecast.description}
                  </Text>
                </>
              ) : (
                <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                  {t('plan.weatherUnavailableShort')}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  message: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14 },
  messageText: { flex: 1, marginLeft: 10 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  day: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14 },
  info: { flex: 1, marginLeft: 12 },
});

export default TripWeather;
