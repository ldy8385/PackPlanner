import React, { ReactNode } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, GearTemplate, Plan, PlanItem } from '../types';
import ActionMenu from '../components/ActionMenu';
import ScreenHeader from '../components/ScreenHeader';
import { useDialog } from '../contexts/DialogContext';
import { formatDate } from '../utils/date';
import { countAllItems, formatWeight } from '../utils/gearHierarchy';
import { PackingSource, toPastSource, toTemplateSource } from '../utils/packingSources';
import { splitTrips } from '../utils/trips';

interface PastTripsScreenProps {
  plans: Plan[];
  templates: GearTemplate[];
  gears: Gear[];
  /** 짐 목록을 고르러 왔으면 누른 것을 돌려준다. 없으면 누른 것을 연다. */
  onPick?: (source: PackingSource) => void;
  onOpenTrip: (plan: Plan) => void;
  onEditTemplateGear: (template: GearTemplate) => void;
  onEditTemplate: (template?: GearTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
  onBack: () => void;
}

/** 다녀온 캠핑과 템플릿을 모두 보는 화면. 템플릿은 여기서 고친다. */
const PastTripsScreen: React.FC<PastTripsScreenProps> = ({
  plans,
  templates,
  gears,
  onPick,
  onOpenTrip,
  onEditTemplateGear,
  onEditTemplate,
  onDeleteTemplate,
  onBack,
}) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { showConfirm } = useDialog();
  // 가져올 짐이 없는 캠핑은 고를 때 빼고 보여 준다
  const past = splitTrips(plans).past.filter(p => !onPick || p.items.length > 0);

  const summarize = (items: PlanItem[]) => {
    const { total, weight } = countAllItems(items);
    return total > 0 ? t('camp.gearSummary', { count: total, weight: formatWeight(weight) }) : t('camp.noGear');
  };
  const formatMonth = (date: Date) =>
    formatDate(date, i18n.language, {
      month: 'short',
      ...(date.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }),
    });

  const confirmDelete = (template: GearTemplate) =>
    showConfirm({
      title: t('gear.deleteTemplateTitle'),
      message: t('gear.deleteTemplateMessage', { name: template.name }),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: () => onDeleteTemplate(template.id),
    });

  const renderTitle = (title: string) => (
    <Text variant="titleMedium" style={[styles.title, { color: colors.onSurface }]}>
      {title}
    </Text>
  );
  const renderEmpty = (message: string) => (
    <Text variant="bodyMedium" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
      {message}
    </Text>
  );
  const renderRow = (id: string, icon: string, name: string, note: string, onPress: () => void, action?: ReactNode) => (
    <View key={id} style={[styles.row, { borderBottomColor: colors.outlineVariant }]}>
      <TouchableOpacity style={styles.main} activeOpacity={0.6} accessibilityRole="button" onPress={onPress}>
        <Icon name={icon} size={24} color={colors.onSurfaceVariant} />
        <View style={styles.text}>
          <Text variant="titleMedium" style={{ color: colors.onSurface }}>
            {name}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {note}
          </Text>
        </View>
      </TouchableOpacity>
      {action}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t('pastTrips.title')} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {renderTitle(t('pastTrips.past'))}
        {past.length === 0 && renderEmpty(t('pastTrips.noPast'))}
        {past.map(plan =>
          renderRow(
            plan.id,
            'history',
            plan.name,
            [formatMonth(plan.startDate), summarize(plan.items)].join(', '),
            () => (onPick ? onPick(toPastSource(plan, gears)) : onOpenTrip(plan)),
            !onPick && <Icon name="chevron-right" size={24} color={colors.onSurfaceVariant} style={styles.chevron} />,
          ),
        )}

        <View style={styles.gap} />
        {renderTitle(t('pastTrips.templates'))}
        {templates.length === 0 && renderEmpty(t('pastTrips.noTemplates'))}
        {templates.map(template => {
          const source = toTemplateSource(template, gears);
          return renderRow(
            template.id,
            'bookmark-outline',
            template.name,
            summarize(source.items),
            () => (onPick ? onPick(source) : onEditTemplateGear(template)),
            <ActionMenu
              actions={[
                {
                  icon: 'pencil-outline',
                  label: t('pastTrips.editGear'),
                  onPress: () => onEditTemplateGear(template),
                },
                { icon: 'format-text', label: t('pastTrips.rename'), onPress: () => onEditTemplate(template) },
                {
                  icon: 'delete-outline',
                  label: t('common.delete'),
                  danger: true,
                  onPress: () => confirmDelete(template),
                },
              ]}
            />,
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          mode="outlined"
          icon="plus"
          textColor={colors.onSurface}
          style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={() => onEditTemplate()}>
          {t('pastTrips.newTemplate')}
        </Button>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  title: { fontWeight: '700' },
  empty: { paddingVertical: 14, lineHeight: 22 },
  gap: { height: 28 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingVertical: 10 },
  text: { flex: 1, marginLeft: 14 },
  chevron: { marginRight: 4 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 52 },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
});

export default PastTripsScreen;
