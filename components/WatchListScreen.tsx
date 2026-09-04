import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Archive, ChevronRight, Plus, ShieldCheck } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getOwnedWatches, getWishlistWatches, Watch } from '../lib/db';

type Props = { status: Watch['status'] };

export default function WatchListScreen({ status }: Props) {
  const router = useRouter();
  const [watches, setWatches] = useState<Watch[]>([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    (status === 'owned' ? getOwnedWatches() : getWishlistWatches())
      .then((items) => { if (active) setWatches(items); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [status]));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.privacyNote}><ShieldCheck size={18} color="#10b981" /><Text style={styles.privacyText}>Private by design. Your collection stays on this device.</Text></View>
      <View style={styles.intro}><View><Text style={styles.eyebrow}>{status === 'owned' ? 'THE VAULT' : 'ON THE RADAR'}</Text><Text style={styles.title}>{status === 'owned' ? 'Your collection.' : 'Pieces to find.'}</Text></View><Text style={styles.count}>{watches.length.toString().padStart(2, '0')}</Text></View>
      {watches.length === 0 ? <View style={styles.empty}><Archive size={30} color="#525252" /><Text style={styles.emptyTitle}>Nothing here yet</Text><Text style={styles.emptyText}>Start building this part of your watch story.</Text><Pressable style={styles.addButton} onPress={() => router.push('/add-watch')}><Plus size={17} color="#07110d" /><Text style={styles.addButtonText}>ADD WATCH</Text></Pressable></View> : <View style={styles.watchList}>{watches.map((watch) => <View key={watch.id} style={styles.watchCard}><View style={styles.watchImage}><Archive size={26} color="#737373" /><Text style={styles.imageLabel}>NO PHOTO</Text></View><View style={styles.watchInfo}><Text style={styles.brand}>{watch.brand}</Text><Text style={styles.model}>{watch.model_name}</Text><Text style={styles.ref}>{watch.reference_number || 'Reference pending'} · {watch.movement_type || 'Movement pending'}</Text><Text style={status === 'owned' ? styles.ownedTag : styles.wishlistTag}>{status.toUpperCase()}</Text></View><ChevronRight size={18} color="#525252" /></View>)}</View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0a0a0a' }, content: { padding: 22, paddingBottom: 44 },
  privacyNote: { backgroundColor: '#101916', borderWidth: 1, borderColor: '#193c30', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30 }, privacyText: { color: '#a7c8ba', fontSize: 12, flex: 1 },
  intro: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }, eyebrow: { color: '#737373', fontSize: 10, letterSpacing: 1.8, fontWeight: '700' }, title: { color: '#f5f5f5', fontSize: 27, fontWeight: '700', marginTop: 5 }, count: { color: '#10b981', fontSize: 29, fontWeight: '700' },
  empty: { minHeight: 280, borderWidth: 1, borderColor: '#262626', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', padding: 28 }, emptyTitle: { color: '#f5f5f5', fontSize: 18, fontWeight: '600', marginTop: 15 }, emptyText: { color: '#737373', fontSize: 12, marginTop: 7, marginBottom: 20 },
  addButton: { backgroundColor: '#10b981', paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }, addButtonText: { color: '#07110d', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  watchList: { gap: 10 }, watchCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#262626', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 13 }, watchImage: { width: 76, height: 86, backgroundColor: '#1e1e1e', alignItems: 'center', justifyContent: 'center', gap: 6 }, imageLabel: { color: '#525252', fontSize: 8, letterSpacing: 0.8 }, watchInfo: { flex: 1 }, brand: { color: '#10b981', fontSize: 10, fontWeight: '700', letterSpacing: 1.4 }, model: { color: '#f5f5f5', fontSize: 17, fontWeight: '600', marginTop: 3 }, ref: { color: '#737373', fontSize: 11, marginTop: 5 }, ownedTag: { color: '#10b981', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 9 }, wishlistTag: { color: '#eab308', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 9 },
});
