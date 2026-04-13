import React, { useState, useEffect } from 'react';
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
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  warningBg: '#FEF3C7',
  warning: '#D97706',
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

const getTodayFormatted = () => {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const formatMoney = (value: number | string) => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

interface Deuda {
  id: string;
  concepto: string;
  saldo_actual: string;
  estado: string;
}

interface AddModalProps {
  visible: boolean;
  type: 'ingreso' | 'gasto';
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddModal({ visible, type, onClose, onSuccess }: AddModalProps) {
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(getTodayFormatted());
  const [notas, setNotas] = useState('');
  const [categoria, setCategoria] = useState('');
  const [loading, setLoading] = useState(false);

  // Debt payment states
  const [isPagoDeuda, setIsPagoDeuda] = useState(false);
  const [deudasActivas, setDeudasActivas] = useState<Deuda[]>([]);
  const [selectedDeuda, setSelectedDeuda] = useState<Deuda | null>(null);
  const [loadingDeudas, setLoadingDeudas] = useState(false);

  useEffect(() => {
    if (visible) {
      setFecha(getTodayFormatted());
    }
  }, [visible]);

  useEffect(() => {
    if (isPagoDeuda && type === 'gasto') {
      fetchDeudasActivas();
    }
  }, [isPagoDeuda]);

  const fetchDeudasActivas = async () => {
    setLoadingDeudas(true);
    try {
      const response = await api.get('/deudas');
      const allDeudas = response.data.data || [];
      setDeudasActivas(allDeudas.filter((d: Deuda) => d.estado === 'activa'));
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las deudas');
    } finally {
      setLoadingDeudas(false);
    }
  };

  const resetForm = () => {
    setConcepto('');
    setMonto('');
    setFecha(getTodayFormatted());
    setNotas('');
    setCategoria('');
    setIsPagoDeuda(false);
    setSelectedDeuda(null);
    setDeudasActivas([]);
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

  const confirmAndSubmit = () => {
    if (isPagoDeuda && selectedDeuda) {
      const montoNum = parseFloat(monto);
      const saldoDeuda = parseFloat(selectedDeuda.saldo_actual);
      if (montoNum > saldoDeuda) {
        Alert.alert(
          'Advertencia',
          `El monto (${formatMoney(montoNum)}) es mayor al saldo de la deuda (${formatMoney(saldoDeuda)}). ¿Continuar?`,
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Continuar', onPress: handleSubmit },
          ]
        );
        return;
      }
    }
    handleSubmit();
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
        const gastoBody: any = {
          concepto: concepto.trim(),
          monto: montoNum,
          fecha_gasto: fechaISO,
          notas: notas.trim() || null,
        };
        if (isPagoDeuda && selectedDeuda) {
          gastoBody.deuda_id = selectedDeuda.id;
        } else {
          gastoBody.categoria = categoria || null;
        }
        await api.post('/gastos', gastoBody);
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
                {/* Toggle pago de deuda */}
                <View testID="toggle-pago-deuda" style={styles.toggleRow}>
                  <View style={styles.toggleInfo}>
                    <Ionicons name="card-outline" size={20} color={COLORS.primary} />
                    <Text style={styles.toggleLabel}>¿Es pago de deuda?</Text>
                  </View>
                  <Switch
                    testID="switch-pago-deuda"
                    value={isPagoDeuda}
                    onValueChange={(val) => {
                      setIsPagoDeuda(val);
                      if (!val) {
                        setSelectedDeuda(null);
                      }
                    }}
                    trackColor={{ false: COLORS.border, true: COLORS.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {isPagoDeuda ? (
                  <>
                    <Text style={styles.label}>Seleccionar deuda</Text>
                    {loadingDeudas ? (
                      <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 12 }} />
                    ) : deudasActivas.length > 0 ? (
                      <View style={styles.selectorList}>
                        {deudasActivas.map((deuda) => (
                          <TouchableOpacity
                            key={deuda.id}
                            testID={`deuda-option-${deuda.id}`}
                            style={[
                              styles.selectorItem,
                              selectedDeuda?.id === deuda.id && styles.selectorItemActive,
                            ]}
                            onPress={() => setSelectedDeuda(deuda)}
                          >
                            <Text
                              style={[
                                styles.selectorItemText,
                                selectedDeuda?.id === deuda.id && styles.selectorItemTextActive,
                              ]}
                            >
                              {deuda.concepto}
                            </Text>
                            <Text
                              style={[
                                styles.selectorItemSubtext,
                                selectedDeuda?.id === deuda.id && styles.selectorItemTextActive,
                              ]}
                            >
                              Saldo: {formatMoney(deuda.saldo_actual)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : (
                      <View style={styles.emptyDeudas}>
                        <Text style={styles.emptyDeudasText}>No hay deudas activas</Text>
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    <Text style={styles.label}>Categoría</Text>
                    <View style={styles.selectorList}>
                      {CATEGORIAS.map((cat) => (
                        <TouchableOpacity
                          key={cat}
                          testID={`categoria-option-${cat}`}
                          style={[
                            styles.selectorItem,
                            categoria === cat && styles.selectorItemActive,
                          ]}
                          onPress={() => setCategoria(categoria === cat ? '' : cat)}
                        >
                          <Text
                            style={[
                              styles.selectorItemText,
                              categoria === cat && styles.selectorItemTextActive,
                            ]}
                          >
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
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
              onPress={confirmAndSubmit}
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  selectorList: {
    gap: 8,
    marginTop: 4,
  },
  selectorItem: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectorItemActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  selectorItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  selectorItemTextActive: {
    color: '#FFFFFF',
  },
  selectorItemSubtext: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  emptyDeudas: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyDeudasText: {
    fontSize: 14,
    color: COLORS.textLight,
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
