import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import api from '@/src/api';
import AddModal from '@/src/components/AddModal';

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
  primaryBg: '#EFF6FF',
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

interface DashboardData {
  usuario: { nombre_completo: string; email: string };
  resumen: {
    total_ingresos: number;
    total_gastos: number;
    saldo_disponible: number;
  };
  ultimos_ingresos: Array<{
    id: string;
    concepto: string;
    monto: string;
    fecha_recibido: string;
  }>;
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showTab, setShowTab] = useState<'ingresos' | 'gastos'>('ingresos');
  const [ultimosGastos, setUltimosGastos] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'ingreso' | 'gasto'>('ingreso');

  const fetchData = async () => {
    try {
      const [dashRes, gastosRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/gastos'),
      ]);
      setData(dashRes.data.data);
      const gastos = gastosRes.data.data || [];
      setUltimosGastos(gastos.slice(0, 5));
    } catch (error: any) {
      if (error.response?.status === 401) {
        await logout();
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Error', 'No se pudieron cargar los datos');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const openModal = (type: 'ingreso' | 'gasto') => {
    setModalType(type);
    setModalVisible(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View testID="dashboard-loading" style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const nombre = data?.usuario?.nombre_completo || user?.nombre_completo || 'Usuario';
  const saldo = data?.resumen?.saldo_disponible || 0;
  const totalIngresos = data?.resumen?.total_ingresos || 0;
  const totalGastos = data?.resumen?.total_gastos || 0;
  const ultIngresos = data?.ultimos_ingresos || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View testID="dashboard-header" style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hola,</Text>
            <Text testID="user-name" style={styles.userName}>{nombre}</Text>
          </View>
          <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.danger} />
          </TouchableOpacity>
        </View>

        {/* Summary Card */}
        <View testID="summary-card" style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Resumen</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>Saldo disponible</Text>
            <Text
              testID="saldo-value"
              style={[styles.balanceValue, { color: saldo >= 0 ? COLORS.success : COLORS.danger }]}
            >
              {formatMoney(saldo)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryItem, { backgroundColor: COLORS.successBg }]}>
              <Ionicons name="trending-up" size={20} color={COLORS.success} />
              <Text style={styles.summaryItemLabel}>Ingresos</Text>
              <Text testID="total-ingresos" style={[styles.summaryItemValue, { color: COLORS.success }]}>
                {formatMoney(totalIngresos)}
              </Text>
            </View>
            <View style={[styles.summaryItem, { backgroundColor: COLORS.dangerBg }]}>
              <Ionicons name="trending-down" size={20} color={COLORS.danger} />
              <Text style={styles.summaryItemLabel}>Gastos</Text>
              <Text testID="total-gastos" style={[styles.summaryItemValue, { color: COLORS.danger }]}>
                {formatMoney(totalGastos)}
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Movements */}
        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Últimos movimientos</Text>
          <View style={styles.toggleContainer}>
            <TouchableOpacity
              testID="toggle-ingresos"
              style={[styles.toggleBtn, showTab === 'ingresos' && styles.toggleBtnActive]}
              onPress={() => setShowTab('ingresos')}
            >
              <Text style={[styles.toggleText, showTab === 'ingresos' && styles.toggleTextActive]}>
                Ingresos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="toggle-gastos"
              style={[styles.toggleBtn, showTab === 'gastos' && styles.toggleBtnActive]}
              onPress={() => setShowTab('gastos')}
            >
              <Text style={[styles.toggleText, showTab === 'gastos' && styles.toggleTextActive]}>
                Gastos
              </Text>
            </TouchableOpacity>
          </View>

          {showTab === 'ingresos' ? (
            ultIngresos.length > 0 ? (
              ultIngresos.map((item) => (
                <View testID={`ingreso-item-${item.id}`} key={item.id} style={styles.transactionItem}>
                  <View style={[styles.transactionIcon, { backgroundColor: COLORS.successBg }]}>
                    <Ionicons name="arrow-down" size={18} color={COLORS.success} />
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionConcepto}>{item.concepto}</Text>
                    <Text style={styles.transactionDate}>{formatDate(item.fecha_recibido)}</Text>
                  </View>
                  <Text style={[styles.transactionMonto, { color: COLORS.success }]}>
                    +{formatMoney(item.monto)}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No hay ingresos recientes</Text>
            )
          ) : (
            ultimosGastos.length > 0 ? (
              ultimosGastos.map((item) => (
                <View testID={`gasto-item-${item.id}`} key={item.id} style={styles.transactionItem}>
                  <View style={[styles.transactionIcon, { backgroundColor: COLORS.dangerBg }]}>
                    <Ionicons name="arrow-up" size={18} color={COLORS.danger} />
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionConcepto}>{item.concepto}</Text>
                    <Text style={styles.transactionDate}>{formatDate(item.fecha_gasto)}</Text>
                  </View>
                  <Text style={[styles.transactionMonto, { color: COLORS.danger }]}>
                    -{formatMoney(item.monto)}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No hay gastos recientes</Text>
            )
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          testID="fab-add-ingreso"
          style={[styles.fabSmall, { backgroundColor: COLORS.success }]}
          onPress={() => openModal('ingreso')}
        >
          <Ionicons name="trending-up" size={20} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity
          testID="fab-add-gasto"
          style={[styles.fabSmall, { backgroundColor: COLORS.danger }]}
          onPress={() => openModal('gasto')}
        >
          <Ionicons name="trending-down" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <AddModal
        visible={modalVisible}
        type={modalType}
        onClose={() => setModalVisible(false)}
        onSuccess={() => {
          setModalVisible(false);
          fetchData();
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
    padding: 16,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 15,
    color: COLORS.textLight,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 12,
  },
  balanceRow: {
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 13,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 30,
    fontWeight: '800',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
  },
  summaryItemLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 6,
  },
  summaryItemValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  recentSection: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: COLORS.primary,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  transactionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionConcepto: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  transactionDate: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  transactionMonto: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textLight,
    fontSize: 14,
    paddingVertical: 20,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 80,
    right: 16,
    gap: 12,
  },
  fabSmall: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
