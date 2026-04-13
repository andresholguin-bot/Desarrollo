import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import api from '../api';

const COLORS = {
  primary: '#1E3A8A',
  success: '#10B981',
  danger: '#EF4444',
  bg: '#F9FAFB',
  card: '#FFFFFF',
  text: '#111827',
  textLight: '#6B7280',
  border: '#E5E7EB',
};

const CATEGORIAS = [
  'Alimentación',
  'Transporte',
  'Servicios',
  'Entretenimiento',
  'Salud',
  'Educación',
  'Otros',
];

interface AddModalProps {
  visible: boolean;
  type: 'ingreso' | 'gasto';
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddModal({ visible, type, onClose, onSuccess }: AddModalProps) {
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState('');
  const [notas, setNotas] = useState('');
  const [categoria, setCategoria] = useState('');
  const [showCategorias, setShowCategorias] = useState(false);
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setConcepto('');
    setMonto('');
    setFecha('');
    setNotas('');
    setCategoria('');
    setShowCategorias(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const formatFechaInput = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    let formatted = '';
    if (cleaned.length > 0) formatted = cleaned.substring(0, 2);
    if (cleaned.length > 2) formatted += '-' + cleaned.substring(2, 4);
    if (cleaned.length > 4) formatted += '-' + cleaned.substring(4, 8);
    setFecha(formatted);
  };

  const parseFechaToISO = (fechaStr: string): string | null => {
    const parts = fechaStr.split('-');
    if (parts.length !== 3) return null;
    const [dd, mm, yyyy] = parts;
    if (!dd || !mm || !yyyy || yyyy.length !== 4) return null;
    const day = parseInt(dd, 10);
    const month = parseInt(mm, 10);
    const year = parseInt(yyyy, 10);
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2000) return null;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  };

  const handleSubmit = async () => {
    if (!concepto.trim()) {
      Alert.alert('Error', 'El concepto es obligatorio');
      return;
    }
    const montoNum = parseFloat(monto);
    if (isNaN(montoNum) || montoNum <= 0) {
      Alert.alert('Error', 'El monto debe ser mayor a 0');
      return;
    }
    if (!fecha || fecha.length < 10) {
      Alert.alert('Error', 'La fecha es obligatoria (DD-MM-YYYY)');
      return;
    }
    const fechaISO = parseFechaToISO(fecha);
    if (!fechaISO) {
      Alert.alert('Error', 'Fecha inválida');
      return;
    }

    setLoading(true);
    try {
      if (type === 'ingreso') {
        await api.post('/ingresos', {
          concepto: concepto.trim(),
          monto: montoNum,
          fecha_recibido: fechaISO,
          notas: notas.trim() || null,
        });
      } else {
        await api.post('/gastos', {
          concepto: concepto.trim(),
          monto: montoNum,
          categoria: categoria || null,
          fecha_gasto: fechaISO,
          notas: notas.trim() || null,
        });
      }
      Alert.alert('Éxito', `${type === 'ingreso' ? 'Ingreso' : 'Gasto'} agregado correctamente`);
      resetForm();
      onSuccess();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Error al guardar';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent testID="add-modal">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text testID="modal-title" style={styles.title}>
                {type === 'ingreso' ? 'Nuevo Ingreso' : 'Nuevo Gasto'}
              </Text>
              <TouchableOpacity testID="modal-close-btn" onPress={handleClose}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Concepto *</Text>
            <TextInput
              testID="input-concepto"
              style={styles.input}
              value={concepto}
              onChangeText={setConcepto}
              placeholder="Ej: Salario mensual"
              placeholderTextColor={COLORS.textLight}
            />

            <Text style={styles.label}>Monto *</Text>
            <TextInput
              testID="input-monto"
              style={styles.input}
              value={monto}
              onChangeText={setMonto}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Fecha (DD-MM-YYYY) *</Text>
            <TextInput
              testID="input-fecha"
              style={styles.input}
              value={fecha}
              onChangeText={formatFechaInput}
              placeholder="DD-MM-YYYY"
              placeholderTextColor={COLORS.textLight}
              keyboardType="number-pad"
              maxLength={10}
            />

            {type === 'gasto' && (
              <>
                <Text style={styles.label}>Categoría</Text>
                <TouchableOpacity
                  testID="categoria-picker-btn"
                  style={styles.input}
                  onPress={() => setShowCategorias(!showCategorias)}
                >
                  <Text style={categoria ? styles.inputText : styles.placeholderText}>
                    {categoria || 'Seleccionar categoría'}
                  </Text>
                </TouchableOpacity>
                {showCategorias && (
                  <View style={styles.categoriasContainer}>
                    {CATEGORIAS.map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        testID={`categoria-option-${cat}`}
                        style={[
                          styles.categoriaItem,
                          categoria === cat && styles.categoriaItemActive,
                        ]}
                        onPress={() => {
                          setCategoria(cat);
                          setShowCategorias(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.categoriaText,
                            categoria === cat && styles.categoriaTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}

            <Text style={styles.label}>Notas (opcional)</Text>
            <TextInput
              testID="input-notas"
              style={[styles.input, styles.textArea]}
              value={notas}
              onChangeText={setNotas}
              placeholder="Agregar notas..."
              placeholderTextColor={COLORS.textLight}
              multiline
              numberOfLines={3}
            />

            <TouchableOpacity
              testID="submit-btn"
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {type === 'ingreso' ? 'Guardar Ingreso' : 'Guardar Gasto'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    fontSize: 22,
    color: COLORS.textLight,
    padding: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
  },
  inputText: {
    fontSize: 16,
    color: COLORS.text,
  },
  placeholderText: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  categoriasContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  categoriaItem: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoriaItemActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoriaText: {
    fontSize: 14,
    color: COLORS.text,
  },
  categoriaTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
