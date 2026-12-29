import React, { Fragment } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Divider, ProgressBar, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { GuideStep } from '../utils/startGuide';

interface StartGuideProps {
  steps: { key: GuideStep; done: boolean }[];
  /** 누르면 그 일을 하는 화면을 연다. 아직 할 수 없는 일은 비워 둔다 */
  actions: Partial<Record<GuideStep, () => void>>;
  onDismiss: () => void;
}

/** 처음 쓰는 사람이 할 일 네 가지. 실제로 하면 체크된다. */
const StartGuide: React.FC<StartGuideProps> = ({ steps, actions, onDismiss }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const done = steps.filter(step => step.done).length;
  const next = steps.find(step => !step.done)?.key;

  const renderStep = ({ key, done: isDone }: StartGuideProps['steps'][number], index: number) => {
    const isNext = key === next;
    // 지금 할 일은 바탕색으로 구분되니 위아래에 선을 긋지 않는다
    const hasLine = index > 0 && !isNext && steps[index - 1].key !== next;
    const action = isDone ? undefined : actions[key];
    return (
      <Fragment key={key}>
        {hasLine && <Divider style={[styles.line, { backgroundColor: colors.outlineVariant }]} />}
        <TouchableOpacity
          style={[styles.step, isNext && { backgroundColor: colors.primaryContainer }]}
          activeOpacity={0.6}
          disabled={!action}
          accessibilityRole="button"
          accessibilityState={{ checked: isDone, disabled: !action }}
          onPress={action}>
          <Icon
            name={isDone ? 'check-circle' : 'circle-outline'}
            size={26}
            color={isDone ? colors.secondary : isNext ? colors.primary : colors.outline}
          />
          <View style={styles.text}>
            <Text
              variant="titleMedium"
              style={[
                styles.name,
                { color: isNext ? colors.onPrimaryContainer : isDone || !action ? colors.onSurfaceVariant : colors.onSurface },
              ]}>
              {t(`guide.${key}`)}
            </Text>
            {!isDone && (
              <Text variant="bodyMedium" style={{ color: isNext ? colors.onPrimaryContainer : colors.onSurfaceVariant }}>
                {t(`guide.${key}Note`)}
              </Text>
            )}
          </View>
          {action && <Icon name="chevron-right" size={24} color={isNext ? colors.onPrimaryContainer : colors.outline} />}
        </TouchableOpacity>
      </Fragment>
    );
  };

  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
        <View style={styles.header}>
          <Text variant="titleLarge" style={[styles.title, { color: colors.onSurface }]}>
            {t('guide.title')}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {t('guide.progress', { total: steps.length, done })}
          </Text>
        </View>
        <ProgressBar
          progress={done / steps.length}
          color={colors.secondary}
          style={[styles.bar, { backgroundColor: colors.outlineVariant }]}
        />
        {steps.map(renderStep)}
      </View>
      <Button mode="text" style={styles.dismiss} onPress={onDismiss}>
        {t('guide.dismiss')}
      </Button>
    </>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 10, paddingTop: 18, paddingBottom: 10 },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 10 },
  title: { fontWeight: '700' },
  bar: { height: 6, borderRadius: 3, marginHorizontal: 10, marginTop: 12, marginBottom: 10 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingHorizontal: 10, borderRadius: 14 },
  text: { flex: 1 },
  name: { fontWeight: '700' },
  line: { marginHorizontal: 10 },
  dismiss: { alignSelf: 'center', marginTop: 4 },
});

export default StartGuide;
