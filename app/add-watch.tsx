import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  Battery,
  Camera,
  Check,
  ChevronDown,
  Clock,
  DollarSign,
  Folder,
  ImagePlus,
  Plus,
  Sparkles,
  Watch as WatchIcon,
  X,
} from 'lucide-react-native';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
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
import { useWatchContext } from '../context/WatchContext';
import type { MovementType, WatchPriority, WatchStatus } from '../lib/db';

const MOVEMENTS: MovementType[] = ['Automatic', 'Quartz', 'Manual', 'Solar'];
const PRIORITIES: WatchPriority[] = ['Low', 'Medium', 'High', 'Grail'];

type FormFieldProps = {
  label: string;
  required?: boolean;
} & React.ComponentProps<typeof TextInput>;

function FormField({ label, required, ...props }: FormFieldProps) {
  return (
    <View style={styles.formGroup}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.requiredStar}> *</Text>}
      </Text>
      <TextInput
        placeholderTextColor="#A3A3A3"
        style={styles.input}
        {...props}
      />
    </View>
  );
}

function dateToYMD(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default function AddWatchModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const horizontalPadding = Math.max(16, Math.min(28, width * 0.055));
  const topPadding = Math.max(12, insets.top > 0 ? insets.top + (Platform.OS === 'android' ? 8 : 4) : 16);

  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditMode = Boolean(id);

  const {
    ownedWatches,
    wishlistWatches,
    collections,
    addWatch,
    updateWatch,
  } = useWatchContext();

  const existingWatch = useMemo(() => {
    if (!id) return null;
    return [...ownedWatches, ...wishlistWatches].find((w) => w.id === id) ?? null;
  }, [id, ownedWatches, wishlistWatches]);

  // Form State
  const [status, setStatus] = useState<WatchStatus>('owned');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [reference, setReference] = useState('');
  const [colorway, setColorway] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [collectionOpen, setCollectionOpen] = useState(false);

  // Specs
  const [caseDiameter, setCaseDiameter] = useState('');
  const [lugWidth, setLugWidth] = useState('');
  const [waterResistance, setWaterResistance] = useState('');
  const [movement, setMovement] = useState<MovementType>('Automatic');
  const [movementOpen, setMovementOpen] = useState(false);
  const [powerReserve, setPowerReserve] = useState('');

  // Battery (for Quartz/Solar)
  const [batteryType, setBatteryType] = useState('');
  const [batteryDate, setBatteryDate] = useState('');
  const [showBatteryDatePicker, setShowBatteryDatePicker] = useState(false);

  // Financials & Target Details
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [showPurchaseDatePicker, setShowPurchaseDatePicker] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');
  const [priority, setPriority] = useState<WatchPriority>('Medium');
  const [wishlistUrl, setWishlistUrl] = useState('');

  // Photos
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Pre-populate when in Edit Mode
useEffect(() => {
  if (existingWatch) {
    setStatus(existingWatch.status || 'owned');
    setBrand(existingWatch.brand || '');
    setModel(existingWatch.model_name || '');
    setReference(existingWatch.reference_number || '');
    setColorway(existingWatch.colorway || '');
    setSelectedCollectionId(existingWatch.collection_id || null);
    setCaseDiameter(existingWatch.case_diameter || '');
    setLugWidth(existingWatch.lug_width || '');
    setWaterResistance(existingWatch.water_resistance || '');
    setMovement(existingWatch.movement_type || 'Automatic');
    setPowerReserve(existingWatch.power_reserve || '');
    setBatteryType(existingWatch.battery_type || '');
    setBatteryDate(existingWatch.last_battery_change || '');
    setPurchasePrice(existingWatch.purchase_price ? String(existingWatch.purchase_price) : '');
    setPurchaseDate(existingWatch.purchase_date || '');
    setTargetPrice(existingWatch.target_price ? String(existingWatch.target_price) : '');
    setPriority((existingWatch.priority as WatchPriority) || 'Medium');
    setWishlistUrl(existingWatch.wishlist_url || '');

    // SAFELY PARSE IMAGES EVEN IF STORED AS A STRING IN SQLITE
    let parsedImages: string[] = [];
    
    if (Array.isArray(existingWatch.images)) {
      parsedImages = existingWatch.images;
    } else if (typeof existingWatch.images === 'string') {
      const rawStr: string = existingWatch.images;
      try {
        const jsonResult = JSON.parse(rawStr);
        if (Array.isArray(jsonResult)) {
          parsedImages = jsonResult.map(String);
        } else if (typeof jsonResult === 'string') {
          parsedImages = jsonResult.split(',').map((s) => s.trim());
        }
      } catch {
        parsedImages = rawStr.split(',').map((s) => s.trim());
      }
    }

    const images: string[] = parsedImages.filter(Boolean);

    if (existingWatch.image_uri && !images.includes(existingWatch.image_uri)) {
      images.unshift(existingWatch.image_uri);
    }

    setImageUris(images);
  }
}, [existingWatch]);

  const isQuartzOrSolar = movement === 'Quartz' || movement === 'Solar';
  const isMechanical = movement === 'Automatic' || movement === 'Manual';

  // Photo handlers
  async function choosePhotos() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('Photos permission needed', 'Allow photo access to choose watch images.');
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 6,
      quality: 0.85,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((asset) => asset.uri);
      setImageUris((prev) => [...prev, ...newUris]);
    }
  }

  async function capturePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('Camera permission needed', 'Allow camera access to take a wrist shot.');
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (!result.canceled) {
      setImageUris((prev) => [...prev, result.assets[0].uri]);
    }
  }

  async function handleSubmit() {
    const trimmedBrand = brand.trim();
    const trimmedModel = model.trim();

    if (!trimmedBrand || !trimmedModel) {
      Alert.alert('Required Information', 'Please provide both a Brand Name and Model Name.');
      return;
    }

    if (saving) return;
    setSaving(true);

    try {
      const parsedPurchasePrice = purchasePrice.trim()
        ? Number(purchasePrice.replace(/[^0-9.]/g, ''))
        : null;
      const parsedTargetPrice = targetPrice.trim()
        ? Number(targetPrice.replace(/[^0-9.]/g, ''))
        : null;

      const payload = {
  status,
  brand: trimmedBrand,
  model_name: trimmedModel,
  reference_number: reference.trim() || null,
  colorway: colorway.trim() || null,
  collection_id: selectedCollectionId || null,
  case_diameter: caseDiameter.trim() || null,
  lug_width: lugWidth.trim() || null,
  water_resistance: waterResistance.trim() || null,
  movement_type: movement,
  power_reserve: isMechanical && powerReserve.trim() ? powerReserve.trim() : null,
  battery_type: isQuartzOrSolar && batteryType.trim() ? batteryType.trim() : null,
  last_battery_change: isQuartzOrSolar && batteryDate.trim() ? batteryDate.trim() : null,
  purchase_price: status === 'owned' && Number.isFinite(parsedPurchasePrice) ? parsedPurchasePrice : null,
  purchase_date: status === 'owned' && purchaseDate.trim() ? purchaseDate.trim() : null,
  target_price: status === 'wishlist' && Number.isFinite(parsedTargetPrice) ? parsedTargetPrice : null,
  priority: status === 'wishlist' ? priority : null,
  wishlist_url: status === 'wishlist' && wishlistUrl.trim() ? wishlistUrl.trim() : null,
  image_uri: imageUris[0] || null,

  // Pass array directly to satisfy Partial<WatchData>
  images: imageUris.length > 0 ? imageUris : null,
};

      if (isEditMode && id) {
        await updateWatch(id, payload);
      } else {
        await addWatch(payload);
      }

      router.back();
    } catch {
      Alert.alert('Error', 'Could not save timepiece details. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const selectedCollection = collections.find((c) => c.id === selectedCollectionId);

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      {/* Modal Grab Handle */}
      <View style={styles.handleContainer}>
        <View style={styles.handle} />
      </View>

      {/* Top Header */}
      <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.headerCopy}>
          <Text numberOfLines={1} style={styles.eyebrow}>
            {isEditMode ? 'MANAGE RECORD' : 'NEW TIMEPIECE'}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { fontSize: Math.min(28, Math.max(22, width * 0.065)) },
            ]}
          >
            {isEditMode ? 'Edit Timepiece' : 'Add Timepiece'}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Close form"
          hitSlop={12}
          style={styles.closeButton}
          onPress={() => router.back()}
        >
          <X color="#171717" size={20} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(32, insets.bottom + 96),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* VAULT / WISHLIST SEGMENTED TOGGLE */}
          <View style={styles.segmentRow}>
            <Pressable
              onPress={() => setStatus('owned')}
              style={[styles.segment, status === 'owned' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, status === 'owned' && styles.segmentTextActive]}>
                Vault Watch
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setStatus('wishlist')}
              style={[styles.segment, status === 'wishlist' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, status === 'wishlist' && styles.segmentTextActive]}>
                Wishlist Target
              </Text>
            </Pressable>
          </View>

          {/* PHOTO UPLOADER */}
          <Text style={styles.sectionHeaderTitle}>PHOTOS & WRIST SHOTS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoStrip}
          >
            {/* First tile: Dotted (+) button */}
            <Pressable
              accessibilityLabel="Upload from library"
              style={styles.addPhotoTile}
              onPress={choosePhotos}
            >
              <Plus size={22} color="#737373" strokeWidth={2.4} />
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </Pressable>

            {/* Quick camera button */}
            <Pressable
              accessibilityLabel="Capture wrist shot"
              style={styles.cameraTile}
              onPress={capturePhoto}
            >
              <Camera size={20} color="#737373" />
              <Text style={styles.addPhotoText}>Camera</Text>
            </Pressable>

            {/* Selected Thumbnails */}
            {imageUris.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.photoThumbnail}>
                <Image source={{ uri }} style={styles.photoImage} />
                {/* Cover badge — only on first image */}
                {index === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverBadgeText}>COVER</Text>
                  </View>
                )}
                <Pressable
                  accessibilityLabel="Remove photo"
                  hitSlop={8}
                  style={styles.removePhotoBadge}
                  onPress={() => setImageUris((prev) => prev.filter((_, i) => i !== index))}
                >
                  <X size={11} color="#FFFFFF" strokeWidth={2.6} />
                </Pressable>
              </View>
            ))}
          </ScrollView>

          {/* CORE DETAILS */}
          <Text style={styles.sectionHeaderTitle}>CORE DETAILS</Text>
          <FormField
            label="BRAND NAME"
            required
            value={brand}
            onChangeText={setBrand}
            placeholder="e.g. Seiko, Casio, Rolex, Cartier"
          />

          <FormField
            label="MODEL NAME"
            required
            value={model}
            onChangeText={setModel}
            placeholder="e.g. G-Shock GA-2100, Prospex Alpinist"
          />

          <FormField
            label="REFERENCE NUMBER"
            value={reference}
            onChangeText={setReference}
            placeholder="e.g. GA-2100-1A1, SPB121J1"
            autoCapitalize="characters"
          />

          <FormField
            label="COLORWAY / VARIANT"
            value={colorway}
            onChangeText={setColorway}
            placeholder="e.g. Stealth Black, Full Metal Silver, Tiffany Blue"
          />

          {/* Collection Assignment */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>COLLECTION ASSIGNMENT</Text>
            <Pressable
              style={styles.select}
              onPress={() => setCollectionOpen((open) => !open)}
            >
              <View style={styles.selectLabelRow}>
                <Folder size={16} color="#737373" />
                <Text numberOfLines={1} style={styles.selectText}>
                  {selectedCollection ? selectedCollection.name : 'None (Unassigned)'}
                </Text>
              </View>
              <ChevronDown size={18} color="#737373" />
            </Pressable>

            {collectionOpen && (
              <View style={styles.dropdown}>
                <Pressable
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSelectedCollectionId(null);
                    setCollectionOpen(false);
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.optionText,
                      selectedCollectionId === null && styles.activeOption,
                    ]}
                  >
                    None (Unassigned)
                  </Text>
                  {selectedCollectionId === null && <Check size={15} color="#1A1A1A" />}
                </Pressable>
                {collections
                  .filter((col) => col.id !== 'all')
                  .map((col) => (
                    <Pressable
                      key={col.id}
                      style={styles.dropdownItem}
                      onPress={() => {
                        setSelectedCollectionId(col.id);
                        setCollectionOpen(false);
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.optionText,
                          selectedCollectionId === col.id && styles.activeOption,
                        ]}
                      >
                        {col.name}
                      </Text>
                      {selectedCollectionId === col.id && <Check size={15} color="#1A1A1A" />}
                    </Pressable>
                  ))}
              </View>
            )}
          </View>

          {/* TECHNICAL SPECIFICATIONS (2-COLUMN GRID) */}
          <Text style={styles.sectionHeaderTitle}>TECHNICAL SPECIFICATIONS</Text>
          <View style={styles.twoColumnRow}>
            <View style={styles.columnItem}>
              <FormField
                label="CASE DIAMETER (MM)"
                value={caseDiameter}
                onChangeText={setCaseDiameter}
                placeholder="e.g. 40mm"
              />
            </View>
            <View style={styles.columnItem}>
              <FormField
                label="LUG WIDTH (MM)"
                value={lugWidth}
                onChangeText={setLugWidth}
                placeholder="e.g. 20mm"
              />
            </View>
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.columnItem}>
              <FormField
                label="WATER RESISTANCE (M)"
                value={waterResistance}
                onChangeText={setWaterResistance}
                placeholder="e.g. 100m / 10 bar"
              />
            </View>
            <View style={styles.columnItem}>
              {isMechanical ? (
                <FormField
                  label="POWER RESERVE (HRS)"
                  value={powerReserve}
                  onChangeText={setPowerReserve}
                  placeholder="e.g. 70 Hours"
                  keyboardType="numeric"
                />
              ) : (
                <FormField
                  label="BATTERY CELL MODEL"
                  value={batteryType}
                  onChangeText={setBatteryType}
                  placeholder="e.g. CR2016"
                  autoCapitalize="characters"
                />
              )}
            </View>
          </View>

          {/* MOVEMENT & BATTERY LOGIC */}
          <Text style={styles.sectionHeaderTitle}>MOVEMENT & POWER</Text>
          <View style={styles.formGroup}>
            <Text style={styles.label}>MOVEMENT TYPE</Text>
            <Pressable
              style={styles.select}
              onPress={() => setMovementOpen((open) => !open)}
            >
              <Text numberOfLines={1} style={styles.selectText}>
                {movement}
              </Text>
              <ChevronDown size={18} color="#737373" />
            </Pressable>

            {movementOpen && (
              <View style={styles.dropdown}>
                {MOVEMENTS.map((type) => (
                  <Pressable
                    key={type}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setMovement(type);
                      setMovementOpen(false);
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.optionText,
                        movement === type && styles.activeOption,
                      ]}
                    >
                      {type}
                    </Text>
                    {movement === type && <Check size={15} color="#1A1A1A" />}
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Conditional Date for Quartz/Solar */}
          {isQuartzOrSolar && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>LAST BATTERY SWAP DATE</Text>
              <Pressable
                style={styles.select}
                onPress={() => setShowBatteryDatePicker(true)}
              >
                <Text
                  numberOfLines={1}
                  style={batteryDate ? styles.selectText : styles.placeholderText}
                >
                  {batteryDate || 'Select swap date (YYYY-MM-DD)'}
                </Text>
                <Clock size={16} color="#737373" />
              </Pressable>

              {showBatteryDatePicker && (
                <DateTimePicker
                  value={batteryDate ? new Date(batteryDate) : new Date()}
                  mode="date"
                  onChange={(_, date) => {
                    setShowBatteryDatePicker(Platform.OS === 'ios');
                    if (date) setBatteryDate(dateToYMD(date));
                  }}
                />
              )}
            </View>
          )}

          {/* FINANCIALS & TARGET DETAILS */}
          <Text style={styles.sectionHeaderTitle}>
            {status === 'owned' ? 'VAULT & FINANCIAL DETAILS' : 'WISHLIST TARGET DETAILS'}
          </Text>

          {status === 'owned' ? (
            <>
              <FormField
                label="PURCHASE PRICE ($)"
                value={purchasePrice}
                onChangeText={setPurchasePrice}
                placeholder="e.g. 850"
                keyboardType="decimal-pad"
              />

              <View style={styles.formGroup}>
                <Text style={styles.label}>PURCHASE DATE</Text>
                <Pressable
                  style={styles.select}
                  onPress={() => setShowPurchaseDatePicker(true)}
                >
                  <Text
                    numberOfLines={1}
                    style={purchaseDate ? styles.selectText : styles.placeholderText}
                  >
                    {purchaseDate || 'Select acquisition date (YYYY-MM-DD)'}
                  </Text>
                  <Clock size={16} color="#737373" />
                </Pressable>

                {showPurchaseDatePicker && (
                  <DateTimePicker
                    value={purchaseDate ? new Date(purchaseDate) : new Date()}
                    mode="date"
                    onChange={(_, date) => {
                      setShowPurchaseDatePicker(Platform.OS === 'ios');
                      if (date) setPurchaseDate(dateToYMD(date));
                    }}
                  />
                )}
              </View>
            </>
          ) : (
            <>
              <FormField
                label="TARGET PRICE ($)"
                value={targetPrice}
                onChangeText={setTargetPrice}
                placeholder="e.g. 1200"
                keyboardType="decimal-pad"
              />

              <View style={styles.formGroup}>
                <Text style={styles.label}>PRIORITY LEVEL</Text>
                <View style={styles.priorityPillRow}>
                  {PRIORITIES.map((lvl) => {
                    const isSelected = priority === lvl;
                    return (
                      <Pressable
                        key={lvl}
                        onPress={() => setPriority(lvl)}
                        style={[
                          styles.priorityPill,
                          isSelected && styles.priorityPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.priorityPillText,
                            isSelected && styles.priorityPillTextActive,
                          ]}
                        >
                          {lvl}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <FormField
                label="STORE / LISTING URL"
                value={wishlistUrl}
                onChangeText={setWishlistUrl}
                placeholder="https://..."
                keyboardType="url"
                autoCapitalize="none"
              />
            </>
          )}
        </ScrollView>

        {/* PRIMARY BOTTOM SUBMISSION BUTTON */}
        <View
          style={[
            styles.bottomBar,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(14, insets.bottom + 8),
            },
          ]}
        >
          <Pressable
            disabled={saving}
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSubmit}
          >
            <Text style={styles.saveButtonText}>
              {saving
                ? 'SAVING...'
                : isEditMode
                ? 'Update Watch'
                : status === 'owned'
                ? 'Save to Vault'
                : 'Save to Wishlist'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D4D4D4',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EEEA',
  },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { color: '#737373', fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { color: '#1A1A1A', fontWeight: '800', marginTop: 4 },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4F2EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  content: {
    paddingTop: 16,
  },
  sectionHeaderTitle: {
    color: '#171717',
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginTop: 22,
    marginBottom: 12,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#F4F2EE',
    borderRadius: 999,
    padding: 4,
    marginBottom: 6,
  },
  segment: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 999,
  },
  segmentActive: { backgroundColor: '#1A1A1A' },
  segmentText: { color: '#737373', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  segmentTextActive: { color: '#FFFFFF' },
  photoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 4,
  },
  addPhotoTile: {
    width: 86,
    height: 86,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#A3A3A3',
    backgroundColor: '#FAFAF8',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cameraTile: {
    width: 86,
    height: 86,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E2DC',
    backgroundColor: '#F4F2EE',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    color: '#737373',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  photoThumbnail: {
    width: 86,
    height: 86,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F0EEEA',
  },
  photoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removePhotoBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(26, 26, 26, 0.8)',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBadge: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    backgroundColor: 'rgba(23, 23, 23, 0.78)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  coverBadgeText: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  formGroup: {
    marginBottom: 14,
  },
  label: {
    color: '#737373',
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginBottom: 8,
  },
  requiredStar: {
    color: '#BE123C',
  },
  input: {
    backgroundColor: '#F4F2EE',
    borderRadius: 12,
    color: '#1A1A1A',
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
  },
  select: {
    backgroundColor: '#F4F2EE',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  selectText: { color: '#1A1A1A', fontSize: 15, flexShrink: 1 },
  placeholderText: { color: '#A3A3A3', fontSize: 15 },
  dropdown: {
    backgroundColor: '#F4F2EE',
    borderRadius: 12,
    marginTop: 6,
    overflow: 'hidden',
  },
  dropdownItem: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: { color: '#737373', fontSize: 14 },
  activeOption: { color: '#1A1A1A', fontWeight: '700' },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  columnItem: {
    flex: 1,
  },
  priorityPillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityPill: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    backgroundColor: '#F4F2EE',
    borderRadius: 10,
    paddingVertical: 12,
  },
  priorityPillActive: {
    backgroundColor: '#1A1A1A',
  },
  priorityPillText: {
    color: '#737373',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  priorityPillTextActive: {
    color: '#FFFFFF',
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E5E2DC',
    paddingTop: 12,
  },
  saveButton: {
    backgroundColor: '#171717',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
