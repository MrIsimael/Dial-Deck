import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Archive, ArrowRight, Battery, Plus, Shirt } from 'lucide-react-native';
import { FlatList, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { getOwnedWatches, Watch } from '../../lib/db';

const categories = ['All', 'Casios', 'Divers', 'Chronographs', 'Dress'];
const dayMs = 24 * 60 * 60 * 1000;

function batteryMonthsLeft(watch: Watch) {
  if (!watch.last_battery_change || !watch.estimated_battery_years) return null;
  const changedAt = new Date(watch.last_battery_change).getTime();
  if (Number.isNaN(changedAt)) return null;
  const expiration = changedAt + watch.estimated_battery_years * 365.25 * dayMs;
  return Math.floor((expiration - Date.now()) / (30.4375 * dayMs));
}

function WatchCard({ watch, onPress }: { watch: Watch; onPress: () => void }) {
  const monthsLeft = batteryMonthsLeft(watch);
  const hasBattery = watch.movement_type === 'Quartz' || watch.movement_type === 'Solar';
  const lowBattery = monthsLeft !== null && monthsLeft <= 3;
  return (
    <Pressable accessibilityLabel={`Open ${watch.brand} ${watch.model_name}`} onPress={onPress} style={styles.card}>
      <View style={styles.imageWrap}>
        {watch.image_uri ? <Image source={{ uri: watch.image_uri }} style={styles.image} /> : <View style={styles.placeholder}><Archive size={28} color="#A3A3A3" /><Text numberOfLines={1} style={styles.placeholderText}>NO PHOTO</Text></View>}
        {hasBattery && <View style={[styles.batteryBadge, lowBattery ? styles.lowBattery : styles.goodBattery]}><Battery size={13} color={lowBattery ? '#BE123C' : '#047857'} /><Text numberOfLines={1} style={lowBattery ? styles.lowBatteryText : styles.goodBatteryText}>{monthsLeft === null ? 'BATTERY' : `${Math.max(0, monthsLeft)} MO`}</Text></View>}
      </View>
      <View style={styles.cardFooter}><View style={styles.cardCopy}><Text numberOfLines={1} style={styles.brand}>{watch.brand.toUpperCase()}</Text><Text numberOfLines={2} style={styles.model}>{watch.model_name}</Text><Text numberOfLines={1} style={styles.reference}>{watch.reference_number || 'Reference pending'}</Text></View><Pressable accessibilityLabel={`Wear ${watch.brand} ${watch.model_name} today`} style={styles.wearButton}><Shirt size={16} color="#FFFFFF" /></Pressable></View>
    </Pressable>
  );
}

export default function VaultRoute() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const numColumns = width >= 768 ? 3 : 2;
  const [watches, setWatches] = useState<Watch[]>([]);
  const [category, setCategory] = useState('All');

  useFocusEffect(useCallback(() => {
    let active = true;
    getOwnedWatches().then((items) => { if (active) setWatches(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []));

  const filteredWatches = useMemo(() => category === 'All' ? watches : watches.filter((watch) => watch.collection_id?.toLowerCase() === category.toLowerCase()), [category, watches]);
  const attentionCount = watches.filter((watch) => { const months = batteryMonthsLeft(watch); return (watch.movement_type === 'Quartz' || watch.movement_type === 'Solar') && months !== null && months <= 3; }).length;

  return <View style={styles.screen}>
    <FlatList
      key={numColumns}
      data={filteredWatches}
      numColumns={numColumns}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      columnWrapperStyle={styles.column}
      renderItem={({ item }) => <WatchCard watch={item} onPress={() => router.push(`/watch/${item.id}`)} />}
      ListHeaderComponent={<>
        <View style={styles.greeting}><View style={styles.greetingCopy}><Text numberOfLines={1} style={styles.caption}>WELCOME BACK</Text><Text numberOfLines={1} style={styles.heading}>My Collection</Text></View><Pressable accessibilityLabel="Add watch" style={styles.addButton} onPress={() => router.push('/add-watch')}><Plus size={21} color="#FFFFFF" /></Pressable></View>
        <View style={styles.healthCard}><View style={styles.healthIcon}><Battery size={19} color="#9A3412" /></View><View style={styles.healthCopy}><Text numberOfLines={1} style={styles.healthLabel}>COLLECTION HEALTH</Text><Text numberOfLines={2} style={styles.healthText}>{attentionCount === 0 ? 'Your collection is in good shape.' : `${attentionCount} ${attentionCount === 1 ? 'watch needs' : 'watches need'} battery attention.`}</Text></View><Pressable accessibilityLabel="View battery details" style={styles.detailsButton}><Text numberOfLines={1} style={styles.detailsText}>VIEW DETAILS</Text><ArrowRight size={15} color="#9A3412" /></Pressable></View>
        <FlatList data={categories} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(item) => item} contentContainerStyle={styles.filters} renderItem={({ item }) => <Pressable onPress={() => setCategory(item)} style={[styles.pill, category === item && styles.pillActive]}><Text numberOfLines={1} style={[styles.pillText, category === item && styles.pillTextActive]}>{item}</Text></Pressable>} />
      </>}
      ListEmptyComponent={<View style={styles.empty}><Archive size={29} color="#A3A3A3" /><Text numberOfLines={1} style={styles.emptyTitle}>Your collection is waiting</Text><Text numberOfLines={2} style={styles.emptyText}>Add an owned watch to start your vault.</Text></View>}
      showsVerticalScrollIndicator={false}
    />
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F2EE' }, listContent: { padding: 20, paddingBottom: 40 }, greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }, greetingCopy: { flex: 1, minWidth: 0 }, caption: { color: '#737373', fontSize: 11, letterSpacing: 1.5, fontWeight: '700' }, heading: { color: '#1A1A1A', fontSize: 31, fontWeight: '800', marginTop: 5 }, addButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginLeft: 16 }, healthCard: { backgroundColor: '#F2E9DD', borderWidth: 1, borderColor: '#E6D7C5', padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderRadius: 18 }, healthIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FBDCC8', alignItems: 'center', justifyContent: 'center', marginRight: 11 }, healthCopy: { flex: 1, minWidth: 0 }, healthLabel: { color: '#9A3412', fontSize: 9, letterSpacing: 1.2, fontWeight: '800' }, healthText: { color: '#431407', fontSize: 13, fontWeight: '600', marginTop: 4 }, detailsButton: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 8 }, detailsText: { color: '#9A3412', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }, filters: { gap: 8, paddingBottom: 20 }, pill: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E2DC', paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999 }, pillActive: { backgroundColor: '#1A1A1A', borderColor: '#1A1A1A' }, pillText: { color: '#737373', fontSize: 12, fontWeight: '600' }, pillTextActive: { color: '#FFFFFF' }, column: { gap: 12, marginBottom: 12 }, card: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5E0', borderRadius: 18, overflow: 'hidden' }, imageWrap: { width: '100%', aspectRatio: 1, backgroundColor: '#F0EEEA', position: 'relative' }, image: { width: '100%', height: '100%', resizeMode: 'cover' }, placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }, placeholderText: { color: '#A3A3A3', fontSize: 8, letterSpacing: 0.8 }, batteryBadge: { position: 'absolute', top: 9, right: 9, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '70%' }, goodBattery: { backgroundColor: '#D1FAE5' }, lowBattery: { backgroundColor: '#FFE4E6' }, goodBatteryText: { color: '#047857', fontSize: 8, fontWeight: '800' }, lowBatteryText: { color: '#BE123C', fontSize: 8, fontWeight: '800' }, cardFooter: { padding: 12, flexDirection: 'row', alignItems: 'flex-end', minHeight: 105 }, cardCopy: { flex: 1, minWidth: 0 }, brand: { color: '#737373', fontSize: 9, letterSpacing: 1.1, fontWeight: '800' }, model: { color: '#1A1A1A', fontSize: 15, lineHeight: 19, fontWeight: '700', marginTop: 4 }, reference: { color: '#A3A3A3', fontSize: 10, marginTop: 5 }, wearButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }, empty: { minHeight: 260, borderWidth: 1, borderColor: '#D6D3CE', borderStyle: 'dashed', borderRadius: 18, alignItems: 'center', justifyContent: 'center', padding: 28 }, emptyTitle: { color: '#1A1A1A', fontSize: 18, fontWeight: '700', marginTop: 14 }, emptyText: { color: '#737373', fontSize: 12, marginTop: 7, textAlign: 'center' },
});
