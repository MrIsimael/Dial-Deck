import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Archive,
  Battery,
  BriefcaseBusiness,
  CalendarDays,
  DollarSign,
  ExternalLink,
  Plus,
  Star,
  Target,
  TrendingUp,
  X,
} from 'lucide-react-native';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWatchContext } from '../../context/WatchContext';
import { Watch, WatchPriority } from '../../lib/db';

type PriorityFilter = 'All' | WatchPriority;
const PRIORITY_FILTERS: PriorityFilter[] = ['All', 'Grail', 'High', 'Medium', 'Low'];
const PRIORITY_CONFIG: Record<WatchPriority, { label: string; bg: string; text: string; dot: string }> = {
  Grail:  { label: 'GRAIL',  bg: '#F3E8FF', text: '#7E22CE', dot: '#A855F7' },
  High:   { label: 'HIGH',   bg: '#FFE4E6', text: '#BE123C', dot: '#F43F5E' },
  Medium: { label: 'MED',    bg: '#FEF9C3', text: '#854D0E', dot: '#EAB308' },
  Low:    { label: 'LOW',    bg: '#DCFCE7', text: '#166534', dot: '#22C55E' },
};

function PriorityBadge({ priority }: { priority?: WatchPriority | null }) {
  if (!priority) return null;
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: cfg.dot }]} />
      <Text numberOfLines={1} style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

function FilterPill({ label, active, count, onPress }: { label: string; active: boolean; count?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.filterPill, active && styles.filterPillActive]}>
      <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
        {label}{count !== undefined ? ` (${count})` : ''}
      </Text>
    </Pressable>
  );
}

function WishlistCard({ watch, onAcquire, onPress }: { watch: Watch; onAcquire: (w: Watch) => void; onPress: (w: Watch) => void }) {
  const isQuartz = watch.movement_type === 'Quartz' || watch.movement_type === 'Solar';
  async function openShop() {
    if (!watch.wishlist_url) return;
    try { await WebBrowser.openBrowserAsync(watch.wishlist_url); }
    catch { Alert.alert('Cannot open link', 'The listing URL could not be opened.'); }
  }
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} onPress={() => onPress(watch)}>
      <View style={styles.thumbnail}>
        {watch.image_uri
          ? <Image source={{ uri: watch.image_uri }} style={styles.image} />
          : <><Archive size={26} color="#A3A3A3" /><Text numberOfLines={1} style={styles.noPhoto}>NO PHOTO</Text></>}
        {watch.priority && (
          <View style={[styles.priorityDot, { backgroundColor: PRIORITY_CONFIG[watch.priority].dot }]} />
        )}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={styles.cardCopy}>
            <Text numberOfLines={1} style={styles.cardBrand}>{watch.brand.toUpperCase()}</Text>
            <Text numberOfLines={2} style={styles.cardModel}>{watch.model_name}</Text>
            {watch.reference_number ? <Text numberOfLines={1} style={styles.cardRef}>Ref. {watch.reference_number}</Text> : null}
          </View>
          <PriorityBadge priority={watch.priority} />
        </View>
        <Text numberOfLines={1} style={styles.cardPrice}>
          {watch.target_price != null ? `$${watch.target_price.toLocaleString()}` : 'PRICE TBD'}
        </Text>
        {isQuartz && (
          <View style={styles.movementRow}>
            <Battery size={11} color="#737373" />
            <Text numberOfLines={1} style={styles.movementText}>{watch.movement_type} — battery date on acquire</Text>
          </View>
        )}
        <View style={styles.cardActions}>
          <Pressable style={styles.acquireBtn} onPress={(e) => { e.stopPropagation?.(); onAcquire(watch); }}>
            <BriefcaseBusiness size={14} color="#FFFFFF" />
            <Text style={styles.acquireBtnText}>ACQUIRED!</Text>
          </Pressable>
          <Pressable style={[styles.shopBtn, !watch.wishlist_url && styles.shopBtnDisabled]} disabled={!watch.wishlist_url} onPress={(e) => { e.stopPropagation?.(); openShop(); }}>
            <ExternalLink size={16} color={watch.wishlist_url ? '#171717' : '#A3A3A3'} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export default function WishlistRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const hp = Math.max(16, Math.min(28, width * 0.055));
  const { wishlistWatches, moveWatchToVault } = useWatchContext();
  const [activeFilter, setActiveFilter] = useState<PriorityFilter>('All');
  const [selectedWatch, setSelectedWatch] = useState<Watch | null>(null);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [batteryDate, setBatteryDate] = useState('');
  const [saving, setSaving] = useState(false);

  const priorityCounts = useMemo(() => {
    const counts: Record<PriorityFilter, number> = { All: wishlistWatches.length, Grail: 0, High: 0, Medium: 0, Low: 0 };
    for (const w of wishlistWatches) { if (w.priority && w.priority in counts) counts[w.priority as WatchPriority] += 1; }
    return counts;
  }, [wishlistWatches]);

  const filteredWatches = useMemo(() => activeFilter === 'All' ? wishlistWatches : wishlistWatches.filter((w) => w.priority === activeFilter), [wishlistWatches, activeFilter]);
  const totalValue = useMemo(() => wishlistWatches.reduce((s, w) => s + (w.target_price ?? 0), 0), [wishlistWatches]);
  const filteredValue = useMemo(() => filteredWatches.reduce((s, w) => s + (w.target_price ?? 0), 0), [filteredWatches]);
  const isQuartzSelected = selectedWatch?.movement_type === 'Quartz' || selectedWatch?.movement_type === 'Solar';

  function openAcquisition(watch: Watch) {
    setSelectedWatch(watch);
    setPurchasePrice(watch.target_price?.toString() ?? '');
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setBatteryDate(new Date().toISOString().slice(0, 10));
  }
  function closeModal() { setSelectedWatch(null); setPurchasePrice(''); setPurchaseDate(''); setBatteryDate(''); }

  async function confirmAcquisition() {
    if (!selectedWatch || saving) return;
    const parsed = purchasePrice.trim() ? Number(purchasePrice.replace(/[^0-9.]/g, '')) : null;
    setSaving(true);
    try {
      await moveWatchToVault(selectedWatch.id, parsed != null && Number.isFinite(parsed) ? parsed : null, purchaseDate.trim() || null);
      closeModal();
    } catch { Alert.alert('Error', 'Could not move watch to vault. Please try again.'); }
    finally { setSaving(false); }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredWatches}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingTop: insets.top + 16, paddingHorizontal: hp }]}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <View>
                <Text style={styles.eyebrow}>ON THE RADAR</Text>
                <Text style={styles.pageTitle}>Wishlist</Text>
              </View>
              <Pressable style={styles.addBtn} onPress={() => router.push('/add-watch')}>
                <Plus size={20} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.summaryBanner}>
              <View style={styles.summaryLeft}>
                <View style={styles.summaryIconRow}>
                  <View style={styles.summaryIconWrap}><Target size={14} color="#854D0E" /></View>
                  <Text style={styles.summaryEyebrow}>TOTAL WISHLIST VALUE</Text>
                </View>
                <Text style={styles.summaryCount}>{wishlistWatches.length} <Text style={styles.summaryCountSuffix}>{wishlistWatches.length === 1 ? 'timepiece' : 'timepieces'}</Text></Text>
                <Text style={styles.summaryAmount}>${totalValue.toLocaleString()}</Text>
              </View>
              <View style={styles.summaryRight}>
                {(['Grail', 'High', 'Medium', 'Low'] as WatchPriority[]).map((p) => {
                  const cfg = PRIORITY_CONFIG[p]; const count = priorityCounts[p];
                  if (count === 0) return null;
                  return (
                    <View key={p} style={styles.summaryRow}>
                      <View style={[styles.summaryDot, { backgroundColor: cfg.dot }]} />
                      <Text style={styles.summaryRowLabel}>{p}</Text>
                      <Text style={styles.summaryRowCount}>{count}</Text>
                    </View>
                  );
                })}
                {wishlistWatches.length === 0 && <Text style={styles.summaryEmpty}>No targets yet</Text>}
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {PRIORITY_FILTERS.map((f) => (
                <FilterPill key={f} label={f} active={activeFilter === f} count={f === 'All' ? undefined : priorityCounts[f]} onPress={() => setActiveFilter(f)} />
              ))}
            </ScrollView>

            {activeFilter !== 'All' && filteredWatches.length > 0 && (
              <View style={styles.filterValueHint}>
                <TrendingUp size={12} color="#737373" />
                <Text style={styles.filterValueHintText}>{filteredWatches.length} {activeFilter} target{filteredWatches.length !== 1 ? 's' : ''} · ${filteredValue.toLocaleString()} combined</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <WishlistCard watch={item} onAcquire={openAcquisition} onPress={(w) => router.push(`/watch/${w.id}`)} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Star size={28} color="#D1A96C" /></View>
            <Text style={styles.emptyTitle}>{activeFilter === 'All' ? 'Your wishlist is clear' : `No ${activeFilter} targets`}</Text>
            <Text style={styles.emptyBody}>{activeFilter === 'All' ? 'Tap (+) to save a dream watch. Your radar is empty for now.' : `Try "All" to see all ${wishlistWatches.length} saved target${wishlistWatches.length !== 1 ? 's' : ''}.`}</Text>
            {activeFilter === 'All' && (
              <Pressable style={styles.emptyAction} onPress={() => router.push('/add-watch')}>
                <Plus size={14} color="#FFFFFF" />
                <Text style={styles.emptyActionText}>ADD DREAM WATCH</Text>
              </Pressable>
            )}
          </View>
        }
        ListFooterComponent={<View style={{ height: 32 + insets.bottom }} />}
      />

      <Modal visible={Boolean(selectedWatch)} transparent animationType="slide" onRequestClose={closeModal}>
        <KeyboardAvoidingView style={styles.sheetBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.sheetDismiss} onPress={closeModal} />
          <View style={[styles.sheet, { paddingBottom: Math.max(28, insets.bottom + 8) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>MOVE TO VAULT</Text>
                <Text style={styles.sheetTitle}>Acquired watch 🎉</Text>
              </View>
              <Pressable onPress={closeModal} style={styles.sheetClose}><X size={18} color="#737373" /></Pressable>
            </View>
            <Text numberOfLines={2} style={styles.sheetWatchName}>
              {selectedWatch?.brand} {selectedWatch?.model_name}{selectedWatch?.colorway ? ` — ${selectedWatch.colorway}` : ''} is joining your collection.
            </Text>

            <View style={styles.inputRow}>
              <DollarSign size={16} color="#737373" />
              <TextInput value={purchasePrice} onChangeText={setPurchasePrice} placeholder="Actual purchase price" placeholderTextColor="#A3A3A3" keyboardType="decimal-pad" style={styles.sheetInput} />
            </View>
            <View style={styles.inputRow}>
              <CalendarDays size={16} color="#737373" />
              <TextInput value={purchaseDate} onChangeText={setPurchaseDate} placeholder="Purchase date (YYYY-MM-DD)" placeholderTextColor="#A3A3A3" style={styles.sheetInput} />
            </View>
            {isQuartzSelected && (
              <>
                <View style={styles.inputRow}>
                  <Battery size={16} color="#737373" />
                  <TextInput value={batteryDate} onChangeText={setBatteryDate} placeholder="Battery install date (YYYY-MM-DD)" placeholderTextColor="#A3A3A3" style={styles.sheetInput} />
                </View>
                <Text style={styles.batteryHint}>Track your battery lifecycle from day one.</Text>
              </>
            )}

            <Pressable style={[styles.confirmBtn, saving && styles.confirmBtnDisabled]} disabled={saving} onPress={confirmAcquisition}>
              <BriefcaseBusiness size={16} color="#FFFFFF" />
              <Text style={styles.confirmBtnText}>{saving ? 'SAVING...' : 'MOVE TO MY VAULT'}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F2EE' },
  listContent: { paddingBottom: 8 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  eyebrow: { color: '#A3A3A3', fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  pageTitle: { color: '#171717', fontSize: 30, fontWeight: '800', marginTop: 4 },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#171717', alignItems: 'center', justifyContent: 'center' },
  summaryBanner: { backgroundColor: '#EADCCB', borderWidth: 1, borderColor: '#DDD0BC', borderRadius: 22, padding: 18, marginBottom: 16, flexDirection: 'row', gap: 12 },
  summaryLeft: { flex: 1, minWidth: 0 },
  summaryIconRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  summaryIconWrap: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(133,77,14,0.15)', alignItems: 'center', justifyContent: 'center' },
  summaryEyebrow: { color: '#854D0E', fontSize: 8.5, fontWeight: '800', letterSpacing: 1.2 },
  summaryCount: { color: '#431407', fontSize: 22, fontWeight: '800' },
  summaryCountSuffix: { fontSize: 14, fontWeight: '600', color: '#78350F' },
  summaryAmount: { color: '#9A3412', fontSize: 14, fontWeight: '700', marginTop: 4 },
  summaryRight: { justifyContent: 'center', gap: 6, minWidth: 90 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryRowLabel: { flex: 1, color: '#78350F', fontSize: 11, fontWeight: '600' },
  summaryRowCount: { color: '#9A3412', fontSize: 11, fontWeight: '800' },
  summaryEmpty: { color: '#A36A3A', fontSize: 11, fontStyle: 'italic' },
  filterRow: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E2DC' },
  filterPillActive: { backgroundColor: '#171717', borderColor: '#171717' },
  filterPillText: { color: '#737373', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  filterPillTextActive: { color: '#FFFFFF' },
  filterValueHint: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 14 },
  filterValueHintText: { color: '#737373', fontSize: 11.5, fontWeight: '600' },
  card: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5E0', borderRadius: 20, overflow: 'hidden', padding: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  cardPressed: { opacity: 0.9, backgroundColor: '#FAFAF9' },
  thumbnail: { width: '30%', aspectRatio: 1, backgroundColor: '#F0EEEA', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 14, overflow: 'hidden' },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  noPhoto: { color: '#A3A3A3', fontSize: 8, letterSpacing: 0.5, fontWeight: '700' },
  priorityDot: { position: 'absolute', top: 7, right: 7, width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: '#FFFFFF' },
  cardBody: { flex: 1, minWidth: 0, paddingHorizontal: 12, paddingVertical: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardCopy: { flex: 1, minWidth: 0 },
  cardBrand: { color: '#A3A3A3', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  cardModel: { color: '#171717', fontSize: 15, fontWeight: '700', lineHeight: 20, marginTop: 3 },
  cardRef: { color: '#A3A3A3', fontSize: 10, marginTop: 2 },
  cardPrice: { color: '#171717', fontSize: 18, fontWeight: '800', marginTop: 10 },
  movementRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  movementText: { color: '#737373', fontSize: 10, fontWeight: '500' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  acquireBtn: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#171717', borderRadius: 999, paddingVertical: 9, paddingHorizontal: 10 },
  acquireBtnText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  shopBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#D6D3CE', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  shopBtnDisabled: { opacity: 0.4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, flexShrink: 0 },
  badgeDot: { width: 5, height: 5, borderRadius: 3 },
  badgeText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, marginTop: 8, borderWidth: 1, borderColor: '#D6D3CE', borderStyle: 'dashed', borderRadius: 22 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#F0EBE3', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { color: '#171717', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  emptyBody: { color: '#737373', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8, maxWidth: 280 },
  emptyAction: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#171717', borderRadius: 999, paddingHorizontal: 20, paddingVertical: 12, marginTop: 20 },
  emptyActionText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,10,10,0.4)' },
  sheetDismiss: { flex: 1 },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 14 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E5E2DC', alignSelf: 'center', marginBottom: 20 },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 },
  sheetEyebrow: { color: '#A3A3A3', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  sheetTitle: { color: '#171717', fontSize: 24, fontWeight: '800', marginTop: 4 },
  sheetClose: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F4F2EE', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  sheetWatchName: { color: '#737373', fontSize: 13, lineHeight: 19, marginBottom: 18, marginTop: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F4F2EE', borderWidth: 1, borderColor: '#E5E2DC', borderRadius: 13, paddingHorizontal: 14, marginBottom: 10 },
  sheetInput: { flex: 1, color: '#171717', paddingVertical: 13, fontSize: 14 },
  batteryHint: { color: '#A3A3A3', fontSize: 11, fontStyle: 'italic', marginBottom: 10, marginLeft: 4 },
  confirmBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#171717', borderRadius: 999, paddingVertical: 16, marginTop: 6 },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
});
