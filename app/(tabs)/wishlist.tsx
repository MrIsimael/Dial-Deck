import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Image } from 'expo-image';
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
import { colors, priority } from '../../theme/colors';

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

type PriorityFilter = 'All' | WatchPriority;
const PRIORITY_FILTERS: PriorityFilter[] = ['All', 'Grail', 'High', 'Medium', 'Low'];

function priorityCfg(p: WatchPriority) {
  return priority[p.toLowerCase() as keyof typeof priority];
}

function PriorityBadge({ priority: p }: { priority?: WatchPriority | null }) {
  if (!p) return null;
  const cfg = priorityCfg(p);
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: cfg.dot }]} />
      <Text numberOfLines={1} style={[styles.badgeText, { color: cfg.text }]}>{p === 'Medium' ? 'MED' : p.toUpperCase()}</Text>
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
          ? <Image source={{ uri: watch.image_uri }} style={styles.image} contentFit="cover" placeholder={blurhash} transition={200} />
          : <><Archive size={26} color={colors.tertiaryLabel} /><Text numberOfLines={1} style={styles.noPhoto}>NO PHOTO</Text></>}
        {watch.priority && (
          <View style={[styles.priorityDot, { backgroundColor: priorityCfg(watch.priority).dot }]} />
        )}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={styles.cardCopy}>
            <Text numberOfLines={1} style={styles.cardBrand}>{watch.brand.toUpperCase()}</Text>
            <Text numberOfLines={2} style={styles.cardModel} selectable>{watch.model_name}</Text>
            {watch.reference_number ? <Text numberOfLines={1} style={styles.cardRef} selectable>Ref. {watch.reference_number}</Text> : null}
          </View>
          <PriorityBadge priority={watch.priority} />
        </View>
        <Text numberOfLines={1} style={styles.cardPrice} selectable>
          {watch.target_price != null ? `$${watch.target_price.toLocaleString()}` : 'PRICE TBD'}
        </Text>
        {isQuartz && (
          <View style={styles.movementRow}>
            <Battery size={11} color={colors.secondaryLabel} />
            <Text numberOfLines={1} style={styles.movementText}>{watch.movement_type} — battery date on acquire</Text>
          </View>
        )}
        <View style={styles.cardActions}>
          <Pressable style={styles.acquireBtn} onPress={(e) => { e.stopPropagation?.(); onAcquire(watch); }}>
            <BriefcaseBusiness size={14} color={colors.systemBackground} />
            <Text style={styles.acquireBtnText}>ACQUIRED!</Text>
          </Pressable>
          <Pressable style={[styles.shopBtn, !watch.wishlist_url && styles.shopBtnDisabled]} disabled={!watch.wishlist_url} onPress={(e) => { e.stopPropagation?.(); openShop(); }}>
            <ExternalLink size={16} color={watch.wishlist_url ? colors.label : colors.tertiaryLabel} />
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
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.listContent, { paddingTop: 16, paddingHorizontal: hp }]}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <View>
                <Text style={styles.eyebrow}>ON THE RADAR</Text>
                <Text style={styles.pageTitle}>Wishlist</Text>
              </View>
              <Pressable style={styles.addBtn} onPress={() => router.push('/add-watch')}>
                <Plus size={20} color={colors.systemBackground} />
              </Pressable>
            </View>

            <View style={styles.summaryBanner}>
              <View style={styles.summaryLeft}>
                <View style={styles.summaryIconRow}>
                  <View style={styles.summaryIconWrap}><Target size={14} color={colors.systemOrange} /></View>
                  <Text style={styles.summaryEyebrow}>TOTAL WISHLIST VALUE</Text>
                </View>
                <Text style={styles.summaryCount}>{wishlistWatches.length} <Text style={styles.summaryCountSuffix}>{wishlistWatches.length === 1 ? 'timepiece' : 'timepieces'}</Text></Text>
                <Text style={styles.summaryAmount}>${totalValue.toLocaleString()}</Text>
              </View>
              <View style={styles.summaryRight}>
                {(['Grail', 'High', 'Medium', 'Low'] as WatchPriority[]).map((p) => {
                  const cfg = priorityCfg(p); const count = priorityCounts[p];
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
                <TrendingUp size={12} color={colors.secondaryLabel} />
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
            <View style={styles.emptyIcon}><Star size={28} color={colors.systemOrange} /></View>
            <Text style={styles.emptyTitle}>{activeFilter === 'All' ? 'Your wishlist is clear' : `No ${activeFilter} targets`}</Text>
            <Text style={styles.emptyBody}>{activeFilter === 'All' ? 'Tap (+) to save a dream watch. Your radar is empty for now.' : `Try "All" to see all ${wishlistWatches.length} saved target${wishlistWatches.length !== 1 ? 's' : ''}.`}</Text>
            {activeFilter === 'All' && (
              <Pressable style={styles.emptyAction} onPress={() => router.push('/add-watch')}>
                <Plus size={14} color={colors.systemBackground} />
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
              <Pressable onPress={closeModal} style={styles.sheetClose}><X size={18} color={colors.secondaryLabel} /></Pressable>
            </View>
            <Text numberOfLines={2} style={styles.sheetWatchName} selectable>
              {selectedWatch?.brand} {selectedWatch?.model_name}{selectedWatch?.colorway ? ` — ${selectedWatch.colorway}` : ''} is joining your collection.
            </Text>

            <View style={styles.inputRow}>
              <DollarSign size={16} color={colors.secondaryLabel} />
              <TextInput value={purchasePrice} onChangeText={setPurchasePrice} placeholder="Actual purchase price" placeholderTextColor={colors.tertiaryLabel} keyboardType="decimal-pad" style={styles.sheetInput} />
            </View>
            <View style={styles.inputRow}>
              <CalendarDays size={16} color={colors.secondaryLabel} />
              <TextInput value={purchaseDate} onChangeText={setPurchaseDate} placeholder="Purchase date (YYYY-MM-DD)" placeholderTextColor={colors.tertiaryLabel} style={styles.sheetInput} />
            </View>
            {isQuartzSelected && (
              <>
                <View style={styles.inputRow}>
                  <Battery size={16} color={colors.secondaryLabel} />
                  <TextInput value={batteryDate} onChangeText={setBatteryDate} placeholder="Battery install date (YYYY-MM-DD)" placeholderTextColor={colors.tertiaryLabel} style={styles.sheetInput} />
                </View>
                <Text style={styles.batteryHint}>Track your battery lifecycle from day one.</Text>
              </>
            )}

            <Pressable style={[styles.confirmBtn, saving && styles.confirmBtnDisabled]} disabled={saving} onPress={confirmAcquisition}>
              <BriefcaseBusiness size={16} color={colors.systemBackground} />
              <Text style={styles.confirmBtnText}>{saving ? 'SAVING...' : 'MOVE TO MY VAULT'}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.groupedBackground },
  listContent: { paddingBottom: 8 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  eyebrow: { color: colors.tertiaryLabel, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  pageTitle: { color: colors.label, fontSize: 30, fontWeight: '800', marginTop: 4 },
  addBtn: { width: 44, height: 44, borderRadius: 22, borderCurve: 'continuous', backgroundColor: colors.label, alignItems: 'center', justifyContent: 'center' },
  summaryBanner: { backgroundColor: colors.secondarySystemFill, borderWidth: 1, borderColor: colors.separator, borderRadius: 22, borderCurve: 'continuous', padding: 18, marginBottom: 16, flexDirection: 'row', gap: 12 },
  summaryLeft: { flex: 1, minWidth: 0 },
  summaryIconRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  summaryIconWrap: { width: 22, height: 22, borderRadius: 11, borderCurve: 'continuous', backgroundColor: colors.systemFill, alignItems: 'center', justifyContent: 'center' },
  summaryEyebrow: { color: colors.systemOrange, fontSize: 8.5, fontWeight: '800', letterSpacing: 1.2 },
  summaryCount: { color: colors.label, fontSize: 22, fontWeight: '800' },
  summaryCountSuffix: { fontSize: 14, fontWeight: '600', color: colors.secondaryLabel },
  summaryAmount: { color: colors.systemOrange, fontSize: 14, fontWeight: '700', marginTop: 4 },
  summaryRight: { justifyContent: 'center', gap: 6, minWidth: 90 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryDot: { width: 7, height: 7, borderRadius: 4, borderCurve: 'continuous' },
  summaryRowLabel: { flex: 1, color: colors.secondaryLabel, fontSize: 11, fontWeight: '600' },
  summaryRowCount: { color: colors.systemOrange, fontSize: 11, fontWeight: '800' },
  summaryEmpty: { color: colors.tertiaryLabel, fontSize: 11, fontStyle: 'italic' },
  filterRow: { flexDirection: 'row', gap: 8, paddingBottom: 14 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderCurve: 'continuous', backgroundColor: colors.systemBackground, borderWidth: 1, borderColor: colors.separator },
  filterPillActive: { backgroundColor: colors.label, borderColor: colors.label },
  filterPillText: { color: colors.secondaryLabel, fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  filterPillTextActive: { color: colors.systemBackground },
  filterValueHint: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 14 },
  filterValueHintText: { color: colors.secondaryLabel, fontSize: 11.5, fontWeight: '600' },
  card: { flexDirection: 'row', backgroundColor: colors.systemBackground, borderWidth: 1, borderColor: colors.separator, borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden', padding: 10, boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)' },
  cardPressed: { opacity: 0.9, backgroundColor: colors.tertiarySystemBackground },
  thumbnail: { width: '30%', aspectRatio: 1, backgroundColor: colors.secondarySystemFill, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 14, borderCurve: 'continuous', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  noPhoto: { color: colors.tertiaryLabel, fontSize: 8, letterSpacing: 0.5, fontWeight: '700' },
  priorityDot: { position: 'absolute', top: 7, right: 7, width: 8, height: 8, borderRadius: 4, borderCurve: 'continuous', borderWidth: 1.5, borderColor: colors.systemBackground },
  cardBody: { flex: 1, minWidth: 0, paddingHorizontal: 12, paddingVertical: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardCopy: { flex: 1, minWidth: 0 },
  cardBrand: { color: colors.tertiaryLabel, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  cardModel: { color: colors.label, fontSize: 15, fontWeight: '700', lineHeight: 20, marginTop: 3 },
  cardRef: { color: colors.tertiaryLabel, fontSize: 10, marginTop: 2 },
  cardPrice: { color: colors.label, fontSize: 18, fontWeight: '800', marginTop: 10 },
  movementRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  movementText: { color: colors.secondaryLabel, fontSize: 10, fontWeight: '500' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  acquireBtn: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.label, borderRadius: 999, borderCurve: 'continuous', paddingVertical: 9, paddingHorizontal: 10 },
  acquireBtnText: { color: colors.systemBackground, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  shopBtn: { width: 38, height: 38, borderRadius: 19, borderCurve: 'continuous', borderWidth: 1, borderColor: colors.separator, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.systemBackground },
  shopBtnDisabled: { opacity: 0.4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderCurve: 'continuous', paddingHorizontal: 8, paddingVertical: 4, flexShrink: 0 },
  badgeDot: { width: 5, height: 5, borderRadius: 3, borderCurve: 'continuous' },
  badgeText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, marginTop: 8, borderWidth: 1, borderColor: colors.separator, borderStyle: 'dashed', borderRadius: 22, borderCurve: 'continuous' },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, borderCurve: 'continuous', backgroundColor: colors.secondarySystemFill, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { color: colors.label, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  emptyBody: { color: colors.secondaryLabel, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8, maxWidth: 280 },
  emptyAction: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.label, borderRadius: 999, borderCurve: 'continuous', paddingHorizontal: 20, paddingVertical: 12, marginTop: 20 },
  emptyActionText: { color: colors.systemBackground, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,10,10,0.4)' },
  sheetDismiss: { flex: 1 },
  sheet: { backgroundColor: colors.systemBackground, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderCurve: 'continuous', paddingHorizontal: 22, paddingTop: 14 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, borderCurve: 'continuous', backgroundColor: colors.systemFill, alignSelf: 'center', marginBottom: 20 },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 },
  sheetEyebrow: { color: colors.tertiaryLabel, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  sheetTitle: { color: colors.label, fontSize: 24, fontWeight: '800', marginTop: 4 },
  sheetClose: { width: 34, height: 34, borderRadius: 17, borderCurve: 'continuous', backgroundColor: colors.secondarySystemBackground, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  sheetWatchName: { color: colors.secondaryLabel, fontSize: 13, lineHeight: 19, marginBottom: 18, marginTop: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.secondarySystemBackground, borderWidth: 1, borderColor: colors.systemFill, borderRadius: 13, borderCurve: 'continuous', paddingHorizontal: 14, marginBottom: 10 },
  sheetInput: { flex: 1, color: colors.label, paddingVertical: 13, fontSize: 14 },
  batteryHint: { color: colors.tertiaryLabel, fontSize: 11, fontStyle: 'italic', marginBottom: 10, marginLeft: 4 },
  confirmBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.label, borderRadius: 999, borderCurve: 'continuous', paddingVertical: 16, marginTop: 6 },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmBtnText: { color: colors.systemBackground, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
});
