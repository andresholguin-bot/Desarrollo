import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import api from '@/src/api';
import AddDebtModal from '@/src/components/AddDebtModal';

const COLORS = {
  primary: '#1E3A8A',
  success: '#10B981',
  successBg: '#ECFDF5',
  danger: '#EF4444',
  dangerBg: '#FEF2F2',
  bg: '#F9FAFB',
  card: '#FFFFFF',
  text: '#111827',
  textLight: '#6B7280',
  border: '#E5E7EB',
  warningBg: '#FEF3C7',
  warning: '#D97706',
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

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

interface Deuda {
  id: string;
  concepto: string;
  monto_original: string;
  saldo_actual: string;
  estado: string;
  fecha_vencimiento: string | null;
  notas: string | null;
  creado_en: string;
}

export default function DebtsScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [deudas, setDeudas] = useState<Deuda[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const fetchDeudas = async () => {
    try {
      const response = await api.get('/deudas');
      setDeudas(response.data.data || []);
    } catch (error: any) {
      if (error.response?.status === 401) {
        await logout();
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Error', 'No se pudieron cargar las deudas');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDeudas();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDeudas();
  };

  const totalPendiente = deudas
    .filter((d) => d.estado === 'activa')
    .reduce((sum, d) => sum + parseFloat(d.saldo_actual), 0);

  const renderDeuda = ({ item }: { item: Deuda }) => {
    const isActive = item.estado === 'activa';
    const saldo = parseFloat(item.saldo_actual);
    const original = parseFloat(item.monto_original);

    return (
      <View testID={`deuda-item-${item.id}`} style={styles.itemCard}>
        <View style={styles.itemTop}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemConcepto} numberOfLines={1}>{item.concepto}</Text>
            <Text style={styles.itemMontos}>
              {formatMoney(saldo)} de {formatMoney(original)}
            </Text>
            {item.fecha_vencimiento && (
              <Text style={styles.itemDate}>
                Vence: {formatDate(item.fecha_vencimiento)}
              </Text>
            )}
            {item.notas ? (
              <Text style={styles.itemNotas} numberOfLines={1}>{item.notas}</Text>
            ) : null}
          </View>
          <View
            style={[
              styles.badge,
              isActive ? styles.badgeDanger : styles.badgeSuccess,
            ]}
          >
            <Text
              testID={`deuda-estado-${item.id}`}
              style={[
                styles.badgeText,
                isActive ? styles.badgeTextDanger : styles.badgeTextSuccess,
              ]}
            >
              {item.estado}
            </Text>
          </View>
        </View>
        {isActive && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBg}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(((original - saldo) / original) * 100, 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round(((original - saldo) / original) * 100)}% pagado
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View testID="debts-loading" style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando deudas...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View testID="debts-header" style={styles.header}>
          <Text style={styles.headerTitle}>Deudas</Text>
        </View>

        {/* Total Pendiente Card */}
        <View testID="total-pendiente-card" style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total deuda pendiente</Text>
          <Text testID="total-pendiente-value" style={styles.totalValue}>
            {formatMoney(totalPendiente)}
          </Text>
          <Text style={styles.totalCount}>
            {deudas.filter((d) => d.estado === 'activa').length} deuda(s) activa(s)
          </Text>
        </View>

        <FlatList
          testID="debts-list"
          data={deudas}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderDeuda}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="card-outline" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>No tienes deudas registradas</Text>
            </View>
          }
        />

        <TouchableOpacity
          testID="add-debt-btn"
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      </View>

      <AddDebtModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={() => {
          setModalVisible(false);
          fetchDeudas();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.textLight,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  totalCard: {
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.danger,
  },
  totalLabel: {
    fontSize: 13,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.danger,
  },
  totalCount: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  itemCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemConcepto: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  itemMontos: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  itemDate: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 4,
  },
  itemNotas: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 4,
    fontStyle: 'italic',
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeDanger: {
    backgroundColor: COLORS.dangerBg,
  },
  badgeSuccess: {
    backgroundColor: COLORS.successBg,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  badgeTextDanger: {
    color: COLORS.danger,
  },
  badgeTextSuccess: {
    color: COLORS.success,
  },
  progressContainer: {
    marginTop: 12,
  },
  progressBg: {
    height: 6,
    backgroundColor: COLORS.bg,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.success,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 4,
    textAlign: 'right',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.textLight,
  },
  addBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
