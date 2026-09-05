import { useState } from 'react';
import { Check, X } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const COLOR_PRESETS = [
  { label: 'Onyx', value: '#171717' },
  { label: 'Amber', value: '#9A3412' },
  { label: 'Emerald', value: '#047857' },
  { label: 'Cobalt', value: '#1D4ED8' },
  { label: 'Violet', value: '#7E22CE' },
  { label: 'Crimson', value: '#BE123C' },
];

export type CreateCollectionModalProps = {
  isOpen?: boolean;
  visible?: boolean;
  onClose: () => void;
  onCreate: (name: string, description?: string, color?: string) => void | Promise<void>;
};

export function CreateCollectionModal({
  isOpen,
  visible,
  onClose,
  onCreate,
}: CreateCollectionModalProps) {
  const isVisible = isOpen ?? visible ?? false;
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLOR_PRESETS[0].value);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate() {
    const trimmedName = name.trim();
    if (!trimmedName || submitting) return;

    setSubmitting(true);
    try {
      await onCreate(trimmedName, description.trim() || undefined, color);
      setName('');
      setDescription('');
      setColor(COLOR_PRESETS[0].value);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(32, insets.bottom + 16) }]}>
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text numberOfLines={1} style={styles.title}>New Collection</Text>
              <Text numberOfLines={1} style={styles.subtitle}>
                Group colorways, variants, or special themes
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Close collection creator"
              onPress={onClose}
              hitSlop={8}
              style={styles.closeButton}
            >
              <X size={18} color="#737373" />
            </Pressable>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>COLLECTION NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Casio G-Shocks"
              placeholderTextColor="#A3A3A3"
              style={styles.input}
              autoFocus
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>DESCRIPTION (OPTIONAL)</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. Octagonal modern classics, stealth and metal variants"
              placeholderTextColor="#A3A3A3"
              style={styles.input}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>ACCENT COLOR</Text>
            <View style={styles.colorPaletteRow}>
              {COLOR_PRESETS.map((preset) => {
                const isSelected = color === preset.value;
                return (
                  <Pressable
                    key={preset.value}
                    accessibilityLabel={preset.label}
                    onPress={() => setColor(preset.value)}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: preset.value },
                      isSelected && styles.colorCircleSelected,
                    ]}
                  >
                    {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={2.6} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            disabled={!name.trim() || submitting}
            style={[
              styles.submitButton,
              (!name.trim() || submitting) && styles.submitButtonDisabled,
            ]}
            onPress={handleCreate}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'CREATING...' : 'CREATE COLLECTION'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default CreateCollectionModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  handleContainer: {
    alignItems: 'center',
    paddingBottom: 14,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D4D4D4',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: '#171717',
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: '#737373',
    fontSize: 12,
    marginTop: 3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F4F2EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#737373',
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F4F2EE',
    borderRadius: 12,
    color: '#171717',
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 14,
  },
  colorPaletteRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingVertical: 4,
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircleSelected: {
    transform: [{ scale: 1.1 }],
    borderWidth: 2,
    borderColor: '#E5E2DC',
  },
  submitButton: {
    backgroundColor: '#171717',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.45,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});

