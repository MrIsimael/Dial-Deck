import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Battery, MoreVertical, Pencil, Shirt } from 'lucide-react-native';
import { getWatchById, logWearToday, Watch } from '../../lib/db';

const dayMs = 24 * 60 * 60 * 1000;

function batteryProgress(watch: Watch) {
  if (!watch.last_battery_change || !watch.estimated_battery_years) return 0;
  const start = new Date(watch.last_battery_change).getTime();
  if (Number.isNaN(start)) return 0;
  const total = watch.estimated_battery_years * 365.25 * dayMs;
  return Math.max(0, Math.min(100, ((start + total - Date.now()) / total) * 100));
}

function Spec({ label, value }: { label: string; value: string }) {
  return <View style={styles.specCard}><Text numberOfLines={1} style={styles.specLabel}>{label}</Text><Text numberOfLines={1} style={styles.specValue}>{value}</Text></View>;
}

export default function WatchDetailRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [watch, setWatch] = useState<Watch | null>(null);

  useEffect(() => {
    if (typeof id === 'string') getWatchById(id).then(setWatch).catch(() => undefined);
  }, [id]);

  const progress = useMemo(() => watch ? batteryProgress(watch) : 0, [watch]);
  const hasBattery = watch?.movement_type === 'Quartz' || watch?.movement_type === 'Solar';

  async function wearToday() {
    if (!watch) return;
    await logWearToday(watch.id);
    setWatch({ ...watch, worn_count: (watch.worn_count || 0) + 1 });
  }

  if (!watch) return <View style={styles.loading}><Text numberOfLines={1} style={styles.loadingText}>Loading watch...</Text></View>;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.hero}>{watch.image_uri ? <Image source={{ uri: watch.image_uri }} style={styles.heroImage} /> : <View style={styles.heroPlaceholder}><Shirt size={54} color="#A3A3A3" /><Text numberOfLines={1} style={styles.heroPlaceholderText}>NO PHOTO</Text></View>}<Pressable accessibilityLabel="Go back" style={[styles.circleButton, styles.backButton]} onPress={() => router.back()}><ArrowLeft size={20} color="#1A1A1A" /></Pressable><Pressable accessibilityLabel="Edit watch" style={[styles.circleButton, styles.menuButton]} onPress={() => Alert.alert('Edit watch', 'Watch editing is coming soon.')}><MoreVertical size={20} color="#1A1A1A" /></Pressable></View>
    <View style={styles.titleBlock}><Text numberOfLines={1} style={styles.brand}>{watch.brand.toUpperCase()}</Text><Text numberOfLines={2} style={styles.model}>{watch.model_name}</Text><View style={styles.wearRow}><View style={styles.wornPill}><Shirt size={14} color="#737373" /><Text numberOfLines={1} style={styles.wornText}>WORN {watch.worn_count || 0} TIMES</Text></View><Pressable style={styles.wearButton} onPress={wearToday}><Text numberOfLines={1} style={styles.wearButtonText}>LOG WEAR TODAY</Text></Pressable></View></View>
    <View style={styles.specGrid}><Spec label="MOVEMENT TYPE" value={watch.movement_type || 'Not set'} /><Spec label="CASE DIAMETER" value={watch.case_diameter || 'Not set'} /><Spec label="WATER RESISTANCE" value={watch.water_resistance || 'Not set'} /><Spec label="LUG WIDTH" value={watch.lug_width || 'Not set'} /></View>
    {hasBattery && <View style={styles.batteryCard}><View style={styles.batteryHeader}><View><Text numberOfLines={1} style={styles.sectionLabel}>BATTERY HEALTH</Text><Text numberOfLines={1} style={styles.batteryTitle}>{watch.battery_type || 'Battery'} battery</Text></View><Battery size={21} color="#047857" /></View><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View><View style={styles.batteryMeta}><Text numberOfLines={1} style={styles.metaText}>{Math.round(progress)}% remaining</Text><Text numberOfLines={1} style={styles.metaText}>{watch.last_battery_change || 'Installation date not set'}</Text></View><Pressable style={styles.replaceButton} onPress={() => Alert.alert('Battery replacement', 'Log a new battery installation from the edit screen.')}><Pencil size={15} color="#FFFFFF" /><Text numberOfLines={1} style={styles.replaceText}>LOG BATTERY REPLACEMENT</Text></Pressable></View>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F2EE' },
  content: { paddingBottom: 40 },
  loading: { flex: 1, backgroundColor: '#F4F2EE', alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#737373' },
  hero: { width: '100%', aspectRatio: 1.15, backgroundColor: '#E8E5E0', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden', position: 'relative' },
  heroImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heroPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  heroPlaceholderText: { color: '#A3A3A3', fontSize: 10, letterSpacing: 1 },
  circleButton: { position: 'absolute', top: 18, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  backButton: { left: 18 }, menuButton: { right: 18 },
  titleBlock: { padding: 22, paddingBottom: 12 }, brand: { color: '#737373', fontSize: 11, letterSpacing: 1.6, fontWeight: '800' },
  model: { color: '#1A1A1A', fontSize: 31, lineHeight: 36, fontWeight: '800', marginTop: 6 },
  wearRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 18 }, wornPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E2DC', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 10, flexShrink: 1 }, wornText: { color: '#737373', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 }, wearButton: { backgroundColor: '#1A1A1A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 11, flex: 1, minWidth: 0, alignItems: 'center' }, wearButtonText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 22, paddingVertical: 10 }, specCard: { width: '48%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5E0', borderRadius: 16, padding: 14, minHeight: 78, justifyContent: 'space-between' }, specLabel: { color: '#A3A3A3', fontSize: 9, letterSpacing: 0.8, fontWeight: '800' }, specValue: { color: '#1A1A1A', fontSize: 15, fontWeight: '700', marginTop: 12 },
  batteryCard: { margin: 22, marginTop: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5E0', borderRadius: 20, padding: 17 }, batteryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, sectionLabel: { color: '#047857', fontSize: 9, letterSpacing: 1.2, fontWeight: '800' }, batteryTitle: { color: '#1A1A1A', fontSize: 19, fontWeight: '800', marginTop: 5 }, progressTrack: { height: 9, backgroundColor: '#D1FAE5', borderRadius: 999, overflow: 'hidden', marginTop: 19 }, progressFill: { height: '100%', backgroundColor: '#10B981', borderRadius: 999 }, batteryMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 9 }, metaText: { color: '#737373', fontSize: 10, flexShrink: 1 }, replaceButton: { backgroundColor: '#1A1A1A', borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, padding: 14, marginTop: 17 }, replaceText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
});
