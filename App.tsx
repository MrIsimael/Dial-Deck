import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Archive, ChevronRight, Plus, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import { databasePromise, initializeDatabase, Watch } from './db';

const starterWatches: Watch[] = [
  { id: 'starter-1', status: 'owned', brand: 'Seiko', model_name: 'Prospex Alpinist', reference_number: 'SPB121J1', movement_type: 'Automatic' },
  { id: 'starter-2', status: 'wishlist', brand: 'Cartier', model_name: 'Santos Medium', reference_number: 'WSSA0029', movement_type: 'Automatic', priority: 'High' },
];

export default function App() {
  const [watches, setWatches] = useState<Watch[]>(starterWatches);
  const [modalVisible, setModalVisible] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [status, setStatus] = useState<'owned' | 'wishlist'>('owned');

  useEffect(() => {
    initializeDatabase().catch(() => undefined);
  }, []);

  const ownedCount = watches.filter((watch) => watch.status === 'owned').length;
  const wishlistCount = watches.filter((watch) => watch.status === 'wishlist').length;

  async function addWatch() {
    if (!brand.trim() || !model.trim()) return;
    const id = Date.now().toString();
    const nextWatch: Watch = { id, status, brand: brand.trim(), model_name: model.trim(), movement_type: 'Automatic', priority: 'Medium' };
    const database = await databasePromise;
    await database.runAsync(
      `INSERT INTO watches (id, status, brand, model_name, movement_type, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id, status, nextWatch.brand, nextWatch.model_name, nextWatch.movement_type ?? null, nextWatch.priority ?? null, new Date().toISOString(),
    );
    setWatches((current) => [nextWatch, ...current]);
    setBrand('');
    setModel('');
    setModalVisible(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>DIAL DECK / 01</Text>
            <Text style={styles.title}>Your collection.</Text>
          </View>
          <View style={styles.avatar}><Text style={styles.avatarText}>DD</Text></View>
        </View>

        <View style={styles.privacyNote}>
          <ShieldCheck size={18} color="#10b981" />
          <Text style={styles.privacyText}>Private by design. Your collection stays on this device.</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBlock}><Text style={styles.statValue}>{ownedCount}</Text><Text style={styles.statLabel}>OWNED</Text></View>
          <View style={styles.statRule} />
          <View style={styles.statBlock}><Text style={styles.statValue}>{wishlistCount}</Text><Text style={styles.statLabel}>WISHLIST</Text></View>
          <View style={styles.statRule} />
          <View style={styles.statBlock}><Text style={styles.statValue}>0</Text><Text style={styles.statLabel}>DUE SOON</Text></View>
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionEyebrow}>THE VAULT</Text><Text style={styles.sectionTitle}>Recent pieces</Text></View>
          <Pressable style={styles.addButton} onPress={() => setModalVisible(true)}><Plus size={18} color="#07110d" /><Text style={styles.addButtonText}>ADD WATCH</Text></Pressable>
        </View>

        <View style={styles.watchList}>
          {watches.map((watch) => (
            <View key={watch.id} style={styles.watchCard}>
              <View style={styles.watchImage}><Archive size={28} color="#737373" /><Text style={styles.imageLabel}>NO PHOTO</Text></View>
              <View style={styles.watchInfo}>
                <Text style={styles.watchBrand}>{watch.brand}</Text>
                <Text style={styles.watchModel}>{watch.model_name}</Text>
                <Text style={styles.watchRef}>{watch.reference_number || 'Reference pending'} · {watch.movement_type || 'Movement pending'}</Text>
                <View style={styles.tagRow}><Text style={watch.status === 'owned' ? styles.ownedTag : styles.wishlistTag}>{watch.status === 'owned' ? 'OWNED' : 'WISHLIST'}</Text>{watch.priority && <Text style={styles.priorityTag}>{watch.priority.toUpperCase()} PRIORITY</Text>}</View>
              </View>
              <ChevronRight size={18} color="#525252" />
            </View>
          ))}
        </View>

        <View style={styles.insight}>
          <Sparkles size={17} color="#10b981" /><View style={styles.insightCopy}><Text style={styles.insightLabel}>COLLECTOR'S NOTE</Text><Text style={styles.insightText}>Add your first photo to make the vault feel like yours.</Text></View><ChevronRight size={17} color="#737373" />
        </View>
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}><View style={styles.modal}>
          <View style={styles.modalHeader}><View><Text style={styles.sectionEyebrow}>NEW PIECE</Text><Text style={styles.modalTitle}>Add to the vault</Text></View><Pressable onPress={() => setModalVisible(false)}><X size={22} color="#a3a3a3" /></Pressable></View>
          <Text style={styles.inputLabel}>BRAND</Text><TextInput value={brand} onChangeText={setBrand} placeholder="e.g. Seiko" placeholderTextColor="#666" style={styles.input} />
          <Text style={styles.inputLabel}>MODEL NAME</Text><TextInput value={model} onChangeText={setModel} placeholder="e.g. Presage Cocktail Time" placeholderTextColor="#666" style={styles.input} />
          <Text style={styles.inputLabel}>STATUS</Text><View style={styles.toggleRow}>{(['owned', 'wishlist'] as const).map((value) => <Pressable key={value} onPress={() => setStatus(value)} style={[styles.toggle, status === value && styles.toggleActive]}><Text style={[styles.toggleText, status === value && styles.toggleTextActive]}>{value.toUpperCase()}</Text></Pressable>)}</View>
          <Pressable style={styles.saveButton} onPress={addWatch}><Text style={styles.saveButtonText}>SAVE WATCH</Text></Pressable>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  content: { padding: 24, paddingBottom: 48 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 26 },
  kicker: { color: '#10b981', fontSize: 11, letterSpacing: 2.2, fontWeight: '700' },
  title: { color: '#f5f5f5', fontSize: 31, fontWeight: '700', marginTop: 6 },
  avatar: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#3a3a3a', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#d4d4d4', fontSize: 12, fontWeight: '700' },
  privacyNote: { backgroundColor: '#101916', borderWidth: 1, borderColor: '#193c30', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 },
  privacyText: { color: '#a7c8ba', fontSize: 12, flex: 1 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 },
  statBlock: { alignItems: 'center', flex: 1 },
  statValue: { color: '#f5f5f5', fontSize: 27, fontWeight: '700' },
  statLabel: { color: '#737373', fontSize: 10, letterSpacing: 1.3, marginTop: 4, fontWeight: '700' },
  statRule: { width: 1, height: 30, backgroundColor: '#2a2a2a' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 15 },
  sectionEyebrow: { color: '#737373', fontSize: 10, letterSpacing: 1.8, fontWeight: '700' },
  sectionTitle: { color: '#f5f5f5', fontSize: 22, fontWeight: '700', marginTop: 5 },
  addButton: { backgroundColor: '#10b981', paddingVertical: 11, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 6 },
  addButtonText: { color: '#07110d', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  watchList: { gap: 10 },
  watchCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#262626', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 13 },
  watchImage: { width: 76, height: 86, backgroundColor: '#1e1e1e', alignItems: 'center', justifyContent: 'center', gap: 6 },
  imageLabel: { color: '#525252', fontSize: 8, letterSpacing: 0.8 },
  watchInfo: { flex: 1 },
  watchBrand: { color: '#10b981', fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  watchModel: { color: '#f5f5f5', fontSize: 17, fontWeight: '600', marginTop: 3 },
  watchRef: { color: '#737373', fontSize: 11, marginTop: 5 },
  tagRow: { flexDirection: 'row', gap: 7, marginTop: 9 },
  ownedTag: { color: '#10b981', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  wishlistTag: { color: '#eab308', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  priorityTag: { color: '#737373', fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  insight: { marginTop: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#262626', paddingVertical: 17, flexDirection: 'row', alignItems: 'center', gap: 11 },
  insightCopy: { flex: 1 }, insightLabel: { color: '#737373', fontSize: 9, letterSpacing: 1.4, fontWeight: '700' }, insightText: { color: '#d4d4d4', fontSize: 12, marginTop: 4 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  modal: { backgroundColor: '#141414', borderTopWidth: 1, borderColor: '#333', padding: 24, paddingBottom: 38 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 }, modalTitle: { color: '#f5f5f5', fontSize: 25, fontWeight: '700', marginTop: 5 },
  inputLabel: { color: '#737373', fontSize: 10, letterSpacing: 1.3, fontWeight: '700', marginBottom: 8, marginTop: 13 },
  input: { backgroundColor: '#0a0a0a', borderWidth: 1, borderColor: '#333', color: '#f5f5f5', paddingHorizontal: 13, paddingVertical: 13, fontSize: 15 },
  toggleRow: { flexDirection: 'row', gap: 8 }, toggle: { borderWidth: 1, borderColor: '#333', padding: 13, flex: 1, alignItems: 'center' }, toggleActive: { borderColor: '#10b981', backgroundColor: '#10271f' }, toggleText: { color: '#737373', fontSize: 10, fontWeight: '700', letterSpacing: 1 }, toggleTextActive: { color: '#10b981' },
  saveButton: { backgroundColor: '#10b981', padding: 16, alignItems: 'center', marginTop: 25 }, saveButtonText: { color: '#07110d', fontWeight: '800', letterSpacing: 1 },
});
