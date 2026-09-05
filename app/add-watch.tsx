import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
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
import { colors } from '../theme/colors';
import { parseDateString, parsePriceNumber } from '../lib/parse';
import {
  deletePersistedImage,
  ensureWatchPhotosDir,
  isPersistedWatchPhoto,
  persistImage,
} from '../lib/filesystem';
import type { MovementType, WatchPriority, WatchStatus } from '../lib/db';

const MOVEMENTS: MovementType[] = ['Automatic', 'Manual', 'Quartz', 'Solar', 'Kinetic / Spring Drive / Other'];
const PRIORITIES: WatchPriority[] = ['Low', 'Medium', 'High', 'Grail'];
const MAX_PHOTOS = 3;

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

type FormFieldProps = {
  label: string;
  required?: boolean;
} & React.ComponentProps<typeof TextInput>;

function FormField({ label, required, ...props }: FormFieldProps) {
  return (
    <View style={styles.formGroup}>
      <Text selectable style={styles.label}>
        {label}
        {required && <Text style={styles.requiredStar}> *</Text>}
      </Text>
      <TextInput
        placeholderTextColor={colors.tertiaryLabel}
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
  const topPadding = 16;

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

  const [status, setStatus] = useState<WatchStatus>('owned');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [nickname, setNickname] = useState('');
  const [reference, setReference] = useState('');
  const [colorway, setColorway] = useState('');
  const [seller, setSeller] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [collectionOpen, setCollectionOpen] = useState(false);

  const [caseDiameter, setCaseDiameter] = useState('');
  const [lugWidth, setLugWidth] = useState('');
  const [waterResistance, setWaterResistance] = useState('');
  const [movement, setMovement] = useState<MovementType>('Automatic');
  const [movementOpen, setMovementOpen] = useState(false);
  const [powerReserve, setPowerReserve] = useState('');

  const [batteryType, setBatteryType] = useState('');
  const [batteryDate, setBatteryDate] = useState('');
  const [showBatteryDatePicker, setShowBatteryDatePicker] = useState(false);

  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [showPurchaseDatePicker, setShowPurchaseDatePicker] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');
  const [priority, setPriority] = useState<WatchPriority>('Medium');
  const [wishlistUrl, setWishlistUrl] = useState('');

  const [imageUris, setImageUris] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

useEffect(() => {
  if (existingWatch) {
    setStatus(existingWatch.status || 'owned');
    setBrand(existingWatch.brand || '');
    setModel(existingWatch.model_name || '');
    setNickname(existingWatch.nickname || '');
    setReference(existingWatch.reference_number || '');
    setColorway(existingWatch.colorway || '');
    setSeller(existingWatch.seller || '');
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

  async function choosePhotos() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('Photos permission needed', 'Allow photo access to choose watch images.');
    }
    const remaining = MAX_PHOTOS - imageUris.length;
    if (remaining <= 0) {
      return Alert.alert('Maximum photos reached', `You can add up to ${MAX_PHOTOS} photos per watch.`);
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((asset) => asset.uri);
      setImageUris((prev) => [...prev, ...newUris].slice(0, MAX_PHOTOS));
    }
  }

  async function capturePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('Camera permission needed', 'Allow camera access to take a wrist shot.');
    }
    if (imageUris.length >= MAX_PHOTOS) {
      return Alert.alert('Maximum photos reached', `You can add up to ${MAX_PHOTOS} photos per watch.`);
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (!result.canceled) {
      setImageUris((prev) => [...prev, result.assets[0].uri].slice(0, MAX_PHOTOS));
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
      await ensureWatchPhotosDir();
      const persistedUris: string[] = [];
      for (const uri of imageUris) {
        if (isPersistedWatchPhoto(uri)) {
          persistedUris.push(uri);
        } else {
            persistedUris.push(await persistImage(uri));
          }
      }

      const finalImages = persistedUris.slice(0, MAX_PHOTOS);

      const parsedPurchasePrice = parsePriceNumber(purchasePrice);
      const parsedTargetPrice = parsePriceNumber(targetPrice);

      const parsedPurchaseDate = parseDateString(purchaseDate);
      const storedPurchaseDate = parsedPurchaseDate
        ? parsedPurchaseDate.toISOString().slice(0, 10)
        : purchaseDate && purchaseDate.trim() || null;

      const parsedBatteryDate = parseDateString(batteryDate);
      const storedBatteryDate = parsedBatteryDate
        ? parsedBatteryDate.toISOString().slice(0, 10)
        : batteryDate && batteryDate.trim() || null;

      const payload = {
  status,
  brand: trimmedBrand,
  model_name: trimmedModel,
  nickname: nickname.trim() || null,
  reference_number: reference.trim() || null,
  colorway: colorway.trim() || null,
  seller: seller.trim() || null,
  collection_id: selectedCollectionId || null,
  case_diameter: caseDiameter.trim() || null,
  lug_width: lugWidth.trim() || null,
  water_resistance: waterResistance.trim() || null,
  movement_type: movement,
  power_reserve: isMechanical && powerReserve.trim() ? powerReserve.trim() : null,
  battery_type: isQuartzOrSolar && batteryType.trim() ? batteryType.trim() : null,
  last_battery_change: isQuartzOrSolar ? storedBatteryDate : null,
  purchase_price: status === 'owned' && parsedPurchasePrice !== null ? parsedPurchasePrice : null,
  purchase_date: status === 'owned' ? storedPurchaseDate : null,
  target_price: status === 'wishlist' && parsedTargetPrice !== null ? parsedTargetPrice : null,
  priority: status === 'wishlist' ? priority : null,
  wishlist_url: status === 'wishlist' && wishlistUrl.trim() ? wishlistUrl.trim() : null,
  image_uri: finalImages[0] || null,

  images: finalImages.length > 0 ? finalImages : null,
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
      <View style={styles.handleContainer}>
        <View style={styles.handle} />
      </View>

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
          <X color={colors.label} size={20} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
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

          <Text selectable style={styles.sectionHeaderTitle}>PHOTOS & WRIST SHOTS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoStrip}
          >
            <Pressable
              accessibilityLabel="Upload from library"
              style={styles.addPhotoTile}
              onPress={choosePhotos}
            >
              <Plus size={22} color={colors.secondaryLabel} strokeWidth={2.4} />
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Capture wrist shot"
              style={styles.cameraTile}
              onPress={capturePhoto}
            >
              <Camera size={20} color={colors.secondaryLabel} />
              <Text style={styles.addPhotoText}>Camera</Text>
            </Pressable>

            {imageUris.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.photoThumbnail}>
                <ExpoImage
                  source={{ uri }}
                  style={styles.photoImage}
                  contentFit="cover"
                  placeholder={blurhash}
                  transition={200}
                />
                {index === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverBadgeText}>COVER</Text>
                  </View>
                )}
                <Pressable
                  accessibilityLabel="Remove photo"
                  hitSlop={8}
                  style={styles.removePhotoBadge}
                  onPress={() => {
                    const removing = imageUris[index];
                    setImageUris((prev) => prev.filter((_, i) => i !== index));
                    if (removing) void deletePersistedImage(removing);
                  }}
                >
                  <X size={11} color={colors.systemBackground} strokeWidth={2.6} />
                </Pressable>
              </View>
            ))}
          </ScrollView>

          <Text selectable style={styles.sectionHeaderTitle}>CORE DETAILS</Text>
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
            label="NICKNAME / CUSTOM NAME"
            value={nickname}
            onChangeText={setNickname}
            placeholder="e.g. Daily Driver, Weekend Beater"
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

          <View style={styles.formGroup}>
            <Text selectable style={styles.label}>COLLECTION ASSIGNMENT</Text>
            <Pressable
              style={styles.select}
              onPress={() => setCollectionOpen((open) => !open)}
            >
              <View style={styles.selectLabelRow}>
                <Folder size={16} color={colors.secondaryLabel} />
                <Text numberOfLines={1} style={styles.selectText}>
                  {selectedCollection ? selectedCollection.name : 'None (Unassigned)'}
                </Text>
              </View>
              <ChevronDown size={18} color={colors.secondaryLabel} />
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
                  {selectedCollectionId === null && <Check size={15} color={colors.label} />}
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
                      {selectedCollectionId === col.id && <Check size={15} color={colors.label} />}
                    </Pressable>
                  ))}
              </View>
            )}
          </View>

          <Text selectable style={styles.sectionHeaderTitle}>TECHNICAL SPECIFICATIONS</Text>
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

          <Text selectable style={styles.sectionHeaderTitle}>MOVEMENT & POWER</Text>
          <View style={styles.formGroup}>
            <Text selectable style={styles.label}>MOVEMENT TYPE</Text>
            <Pressable
              style={styles.select}
              onPress={() => setMovementOpen((open) => !open)}
            >
              <Text numberOfLines={1} style={styles.selectText}>
                {movement}
              </Text>
              <ChevronDown size={18} color={colors.secondaryLabel} />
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
                    {movement === type && <Check size={15} color={colors.label} />}
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {isQuartzOrSolar && (
            <View style={styles.formGroup}>
              <Text selectable style={styles.label}>LAST BATTERY SWAP DATE</Text>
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
                <Clock size={16} color={colors.secondaryLabel} />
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

          <Text selectable style={styles.sectionHeaderTitle}>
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
                <Text selectable style={styles.label}>PURCHASE DATE</Text>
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
                  <Clock size={16} color={colors.secondaryLabel} />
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

              <FormField
                label="SELLER / RETAILER"
                value={seller}
                onChangeText={setSeller}
                placeholder="e.g. Tourneau, AD NYC, Chrono24 Seller"
              />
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
                <Text selectable style={styles.label}>PRIORITY LEVEL</Text>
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
                label="SELLER / RETAILER"
                value={seller}
                onChangeText={setSeller}
                placeholder="e.g. Trusted Dealer, Grey Market, Boutique"
              />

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
    backgroundColor: colors.systemBackground,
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
    backgroundColor: colors.systemFill,
    borderCurve: 'continuous',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.separator,
  },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { color: colors.secondaryLabel, fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { color: colors.label, fontWeight: '800', marginTop: 4 },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondarySystemBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    borderCurve: 'continuous',
  },
  content: {
    paddingTop: 16,
  },
  sectionHeaderTitle: {
    color: colors.label,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginTop: 22,
    marginBottom: 12,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 999,
    padding: 4,
    marginBottom: 6,
    borderCurve: 'continuous',
  },
  segment: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  segmentActive: { backgroundColor: colors.label },
  segmentText: { color: colors.secondaryLabel, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  segmentTextActive: { color: colors.systemBackground },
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
    borderColor: colors.tertiaryLabel,
    backgroundColor: colors.tertiarySystemBackground,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderCurve: 'continuous',
  },
  cameraTile: {
    width: 86,
    height: 86,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.systemFill,
    backgroundColor: colors.secondarySystemBackground,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderCurve: 'continuous',
  },
  addPhotoText: {
    color: colors.secondaryLabel,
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
    backgroundColor: colors.secondarySystemFill,
    borderCurve: 'continuous',
  },
  photoImage: {
    width: '100%',
    height: '100%',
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
    borderCurve: 'continuous',
  },
  coverBadge: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    backgroundColor: 'rgba(23, 23, 23, 0.78)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderCurve: 'continuous',
  },
  coverBadgeText: {
    color: colors.systemBackground,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  formGroup: {
    marginBottom: 14,
  },
  label: {
    color: colors.secondaryLabel,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginBottom: 8,
  },
  requiredStar: {
    color: colors.systemRed,
  },
  input: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 12,
    color: colors.label,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    borderCurve: 'continuous',
  },
  select: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderCurve: 'continuous',
  },
  selectLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  selectText: { color: colors.label, fontSize: 15, flexShrink: 1 },
  placeholderText: { color: colors.tertiaryLabel, fontSize: 15 },
  dropdown: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 12,
    marginTop: 6,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  dropdownItem: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: { color: colors.secondaryLabel, fontSize: 14 },
  activeOption: { color: colors.label, fontWeight: '700' },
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
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 10,
    paddingVertical: 12,
    borderCurve: 'continuous',
  },
  priorityPillActive: {
    backgroundColor: colors.label,
  },
  priorityPillText: {
    color: colors.secondaryLabel,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  priorityPillTextActive: {
    color: colors.systemBackground,
  },
  bottomBar: {
    backgroundColor: colors.systemBackground,
    borderTopWidth: 1,
    borderColor: colors.systemFill,
    paddingTop: 12,
  },
  saveButton: {
    backgroundColor: colors.label,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.10)',
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonText: {
    color: colors.systemBackground,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
