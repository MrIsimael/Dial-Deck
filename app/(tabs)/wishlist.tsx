import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Archive, BriefcaseBusiness, CalendarDays, ExternalLink, Plus, X } from 'lucide-react-native';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getWishlistWatches, moveToVault, Watch } from '../../lib/db';

function PriorityChip({ priority }: { priority: Watch['priority'] }) {
  const high = priority === 'High';
  return <Text numberOfLines={1} style={[styles.priority, high ? styles.highPriority : styles.grailPriority]}>{high ? 'HIGH PRIORITY' : priority === 'Low' ? 'LOW PRIORITY' : 'GRAIL'}</Text>;
}

function WishlistCard({ watch, onAcquire }: { watch: Watch; onAcquire: (watch: Watch) => void }) {
  async function openShop() {
    if (watch.wishlist_url) await WebBrowser.openBrowserAsync(watch.wishlist_url);
  }

  return <View style={styles.card}>
    <View style={styles.thumbnail}>{watch.image_uri ? <Image source={{ uri: watch.image_uri }} style={styles.image} /> : <><Archive size={28} color="#A3A3A3" /><Text numberOfLines={1} style={styles.noPhoto}>NO PHOTO</Text></>}</View>
    <View style={styles.cardBody}>
      <View style={styles.cardTop}><View style={styles.copy}><Text numberOfLines={1} style={styles.brand}>{watch.brand.toUpperCase()}</Text><Text numberOfLines={2} style={styles.model}>{watch.model_name}</Text><Text numberOfLines={1} style={styles.reference}>{watch.reference_number || 'Reference pending'}</Text></View><PriorityChip priority={watch.priority} /></View>
      <Text numberOfLines={1} style={styles.price}>{watch.target_price !== null && watch.target_price !== undefined ? `$${watch.target_price.toLocaleString()}` : 'PRICE TBD'}</Text>
      <View style={styles.actions}><Pressable style={styles.acquiredButton} onPress={() => onAcquire(watch)}><BriefcaseBusiness size={15} color="#FFFFFF" /><Text numberOfLines={1} style={styles.acquiredText}>ACQUIRED</Text></Pressable><Pressable accessibilityLabel="Open shop link" disabled={!watch.wishlist_url} onPress={openShop} style={[styles.shopButton, !watch.wishlist_url && styles.disabled]}><ExternalLink size={17} color={watch.wishlist_url ? '#1A1A1A' : '#A3A3A3'} /></Pressable></View>
    </View>
  </View>;
}

export default function WishlistRoute() {
  const router = useRouter();
  const [watches, setWatches] = useState<Watch[]>([]);
  const [selectedWatch, setSelectedWatch] = useState<Watch | null>(null);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [saving, setSaving] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    getWishlistWatches().then((items) => { if (active) setWatches(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []));

  const totalValue = useMemo(() => watches.reduce((total, watch) => total + (watch.target_price || 0), 0), [watches]);

  function openAcquisition(watch: Watch) {
    setSelectedWatch(watch);
    setPurchasePrice(watch.target_price?.toString() || '');
    setPurchaseDate(new Date().toISOString().slice(0, 10));
  }

  async function confirmAcquisition() {
    if (!selectedWatch || saving) return;
    setSaving(true);
    try {
      const parsedPrice = purchasePrice.trim() ? Number(purchasePrice.replace(/[^0-9.]/g, '')) : null;
      await moveToVault(selectedWatch.id, Number.isFinite(parsedPrice) ? parsedPrice : null, purchaseDate.trim() || null);
      setWatches((current) => current.filter((watch) => watch.id !== selectedWatch.id));
      setSelectedWatch(null);
    } finally {
      setSaving(false);
    }
  }

  return <View style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}><View><Text numberOfLines={1} style={styles.eyebrow}>ON THE RADAR</Text><Text numberOfLines={1} style={styles.title}>Wishlist</Text></View><Pressable accessibilityLabel="Add watch" style={styles.addButton} onPress={() => router.push('/add-watch')}><Plus size={20} color="#FFFFFF" /></Pressable></View>
      <View style={styles.summary}><Text numberOfLines={1} style={styles.summaryLabel}>WISHLIST VALUE</Text><Text numberOfLines={1} style={styles.summaryTitle}>{watches.length} {watches.length === 1 ? 'Target Timepiece' : 'Target Timepieces'}</Text><Text numberOfLines={1} style={styles.summaryAmount}>${totalValue.toLocaleString()} Total</Text></View>
      {watches.length === 0 ? <View style={styles.empty}><Archive size={30} color="#A3A3A3" /><Text numberOfLines={1} style={styles.emptyTitle}>Your wishlist is clear</Text><Text numberOfLines={2} style={styles.emptyText}>Save the next piece you cannot stop thinking about.</Text></View> : <View style={styles.list}>{watches.map((watch) => <WishlistCard key={watch.id} watch={watch} onAcquire={openAcquisition} />)}</View>}
    </ScrollView>
    <Modal visible={Boolean(selectedWatch)} transparent animationType="slide" onRequestClose={() => setSelectedWatch(null)}><KeyboardAvoidingView style={styles.sheetBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={styles.sheet}><View style={styles.sheetHeader}><View style={styles.sheetCopy}><Text numberOfLines={1} style={styles.eyebrow}>MOVE TO VAULT</Text><Text numberOfLines={1} style={styles.sheetTitle}>Acquired watch</Text></View><Pressable accessibilityLabel="Close acquisition sheet" onPress={() => setSelectedWatch(null)}><X size={21} color="#737373" /></Pressable></View><Text numberOfLines={2} style={styles.sheetPrompt}>{selectedWatch?.brand} {selectedWatch?.model_name} is joining your collection.</Text><View style={styles.inputRow}><BriefcaseBusiness size={17} color="#737373" /><TextInput value={purchasePrice} onChangeText={setPurchasePrice} placeholder="Actual purchase price" placeholderTextColor="#A3A3A3" keyboardType="decimal-pad" style={styles.sheetInput} /></View><View style={styles.inputRow}><CalendarDays size={17} color="#737373" /><TextInput value={purchaseDate} onChangeText={setPurchaseDate} placeholder="Purchase date (YYYY-MM-DD)" placeholderTextColor="#A3A3A3" style={styles.sheetInput} /></View><Pressable disabled={saving} style={[styles.confirmButton, saving && styles.disabled]} onPress={confirmAcquisition}><Text numberOfLines={1} style={styles.confirmText}>{saving ? 'SAVING...' : 'CONFIRM ACQUISITION'}</Text></Pressable></View></KeyboardAvoidingView></Modal>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F2EE' }, content: { padding: 20, paddingBottom: 44 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }, eyebrow: { color: '#737373', fontSize: 10, letterSpacing: 1.6, fontWeight: '800' }, title: { color: '#1A1A1A', fontSize: 31, fontWeight: '800', marginTop: 5 }, addButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center' }, summary: { backgroundColor: '#EADCCB', borderWidth: 1, borderColor: '#DFCDB8', borderRadius: 20, padding: 18, marginBottom: 18 }, summaryLabel: { color: '#854D0E', fontSize: 9, letterSpacing: 1.4, fontWeight: '800' }, summaryTitle: { color: '#431407', fontSize: 20, fontWeight: '800', marginTop: 8 }, summaryAmount: { color: '#9A3412', fontSize: 14, fontWeight: '700', marginTop: 4 }, list: { gap: 12 }, card: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5E0', borderRadius: 20, overflow: 'hidden', padding: 10 }, thumbnail: { width: '31%', aspectRatio: 1, backgroundColor: '#F0EEEA', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 14, overflow: 'hidden' }, image: { width: '100%', height: '100%', resizeMode: 'cover' }, noPhoto: { color: '#A3A3A3', fontSize: 8, letterSpacing: 0.6 }, cardBody: { flex: 1, minWidth: 0, paddingHorizontal: 13, paddingVertical: 3 }, cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }, copy: { flex: 1, minWidth: 0 }, brand: { color: '#737373', fontSize: 9, letterSpacing: 1.1, fontWeight: '800' }, model: { color: '#1A1A1A', fontSize: 16, lineHeight: 20, fontWeight: '700', marginTop: 4 }, reference: { color: '#A3A3A3', fontSize: 10, marginTop: 4 }, priority: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5, fontSize: 8, fontWeight: '800', letterSpacing: 0.4, flexShrink: 1 }, highPriority: { color: '#BE123C', backgroundColor: '#FFE4E6' }, grailPriority: { color: '#7E22CE', backgroundColor: '#F3E8FF' }, price: { color: '#1A1A1A', fontSize: 18, fontWeight: '800', marginTop: 12 }, actions: { flexDirection: 'row', gap: 8, marginTop: 12 }, acquiredButton: { flex: 1, minWidth: 0, backgroundColor: '#1A1A1A', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }, acquiredText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.7 }, shopButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#D6D3CE', alignItems: 'center', justifyContent: 'center' }, disabled: { opacity: 0.45 }, empty: { minHeight: 270, borderWidth: 1, borderColor: '#D6D3CE', borderStyle: 'dashed', borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 28 }, emptyTitle: { color: '#1A1A1A', fontSize: 18, fontWeight: '700', marginTop: 14 }, emptyText: { color: '#737373', fontSize: 12, marginTop: 7, textAlign: 'center' }, sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(26,26,26,0.35)' }, sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 34 }, sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, sheetCopy: { flex: 1, minWidth: 0 }, sheetTitle: { color: '#1A1A1A', fontSize: 24, fontWeight: '800', marginTop: 5 }, sheetPrompt: { color: '#737373', fontSize: 13, lineHeight: 19, marginTop: 18, marginBottom: 15 }, inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F4F2EE', borderWidth: 1, borderColor: '#E5E2DC', borderRadius: 13, paddingHorizontal: 13, marginTop: 9 }, sheetInput: { flex: 1, minWidth: 0, color: '#1A1A1A', paddingVertical: 13, fontSize: 14 }, confirmButton: { backgroundColor: '#1A1A1A', borderRadius: 999, padding: 16, alignItems: 'center', marginTop: 19 }, confirmText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
});
