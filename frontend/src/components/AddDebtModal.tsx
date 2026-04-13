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

const getTodayFormatted = () => {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

interface AddDebtModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddDebtModal({ visible, onClose, onSuccess }: AddDebtModalProps) {
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(getTodayFormatted());
  const [notas, setNotas] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setConcepto('');
    setMonto('');
    setFecha(getTodayFormatted());
    setNotas('');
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

    const body: any = {
      concepto: concepto.trim(),
      monto_original: montoNum,
    };

    if (fecha && fecha.length === 10) {
      const fechaISO = parseFechaToISO(fecha);
      if (fechaISO) {
        body.fecha_vencimiento = fechaISO;
      }
    }

    if (notas.trim()) {
      body.notas = notas.trim();
    }

    setLoading(true);
    try {
      await api.post('/deudas', body);
      Alert.alert('Éxito', 'Deuda registrada correctamente');
      resetForm();
      onSuccess();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Error al guardar la deuda';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent testID="add-debt-modal">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text testID="debt-modal-title" style={styles.title}>Nueva Deuda</Text>
              <TouchableOpacity testID="debt-modal-close-btn" onPress={handleClose}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Concepto *</Text>
            <TextInput
              testID="debt-input-concepto"
              style={styles.input}
              value={concepto}
              onChangeText={setConcepto}
              placeholder="Ej: Préstamo personal"
              placeholderTextColor={COLORS.textLight}
            />

            <Text style={styles.label}>Monto original *</Text>
            <TextInput
              testID="debt-input-monto"
              style={styles.input}
              value={monto}
              onChangeText={setMonto}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Fecha de vencimiento (opcional)</Text>
            <TextInput
              testID="debt-input-fecha"
              style={styles.input}
              value={fecha}
              onChangeText={formatFechaInput}
              placeholder="DD-MM-YYYY"
              placeholderTextColor={COLORS.textLight}
              keyboardType="number-pad"
              maxLength={10}
            />

            <Text style={styles.label}>Notas (opcional)</Text>
            <TextInput
              testID="debt-input-notas"
              style={[styles.input, styles.textArea]}
              value={notas}
              onChangeText={setNotas}
              placeholder="Agregar notas..."
              placeholderTextColor={COLORS.textLight}
              multiline
              numberOfLines={3}
            />

            <View style={styles.buttonRow}>
              <TouchableOpacity
                testID="debt-cancel-btn"
                style={styles.cancelBtn}
                onPress={handleClose}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="debt-submit-btn"
                style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 20,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  submitBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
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
