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

export default function TransactionsScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'ingresos' | 'gastos'>('ingresos');
  const [ingresos, setIngresos] = useState<any[]>([]);
  const [gastos, setGastos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'ingreso' | 'gasto'>('ingreso');

  const fetchData = async () => {
    try {
      const [ingresosRes, gastosRes] = await Promise.all([
        api.get('/ingresos'),
        api.get('/gastos'),
      ]);
      setIngresos(ingresosRes.data.data || []);
      setGastos(gastosRes.data.data || []);
    } catch (error: any) {
      if (error.response?.status === 401) {
        await logout();
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Error', 'No se pudieron cargar las transacciones');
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

  const openModal = () => {
    setModalType(activeTab === 'ingresos' ? 'ingreso' : 'gasto');
    setModalVisible(true);
  };

  const renderIngreso = ({ item }: { item: any }) => (
    <View testID={`ingreso-row-${item.id}`} style={styles.itemCard}>
      <View style={[styles.itemIcon, { backgroundColor: COLORS.successBg }]}>
        <Ionicons name="arrow-down" size={18} color={COLORS.success} />
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemConcepto} numberOfLines={1}>{item.concepto}</Text>
        <Text style={styles.itemDate}>{formatDate(item.fecha_recibido)}</Text>
        {item.notas ? <Text style={styles.itemNotas} numberOfLines={1}>{item.notas}</Text> : null}
      </View>
      <Text style={[styles.itemMonto, { color: COLORS.success }]}>
        +{formatMoney(item.monto)}
      </Text>
    </View>
  );

  const renderGasto = ({ item }: { item: any }) => (
    <View testID={`gasto-row-${item.id}`} style={styles.itemCard}>
      <View style={[styles.itemIcon, { backgroundColor: COLORS.dangerBg }]}>
        <Ionicons name="arrow-up" size={18} color={COLORS.danger} />
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemConcepto} numberOfLines={1}>{item.concepto}</Text>
        <View style={styles.itemMeta}>
          <Text style={styles.itemDate}>{formatDate(item.fecha_gasto)}</Text>
          {item.categoria ? (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.categoria}</Text>
            </View>
          ) : null}
        </View>
        {item.notas ? <Text style={styles.itemNotas} numberOfLines={1}>{item.notas}</Text> : null}
      </View>
      <Text style={[styles.itemMonto, { color: COLORS.danger }]}>
        -{formatMoney(item.monto)}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View testID="transactions-loading" style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando transacciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentData = activeTab === 'ingresos' ? ingresos : gastos;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View testID="transactions-header" style={styles.header}>
          <Text style={styles.headerTitle}>Transacciones</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            testID="tab-ingresos"
            style={[styles.tab, activeTab === 'ingresos' && styles.tabActive]}
            onPress={() => setActiveTab('ingresos')}
          >
            <Ionicons
              name="trending-up"
              size={16}
              color={activeTab === 'ingresos' ? '#FFF' : COLORS.success}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.tabText, activeTab === 'ingresos' && styles.tabTextActive]}>
              Ingresos ({ingresos.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="tab-gastos"
            style={[styles.tab, activeTab === 'gastos' && styles.tabActive]}
            onPress={() => setActiveTab('gastos')}
          >
            <Ionicons
              name="trending-down"
              size={16}
              color={activeTab === 'gastos' ? '#FFF' : COLORS.danger}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.tabText, activeTab === 'gastos' && styles.tabTextActive]}>
              Gastos ({gastos.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* List */}
        <FlatList
          testID="transactions-list"
          data={currentData}
          keyExtractor={(item) => item.id.toString()}
          renderItem={activeTab === 'ingresos' ? renderIngreso : renderGasto}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name={activeTab === 'ingresos' ? 'trending-up' : 'trending-down'}
                size={48}
                color={COLORS.border}
              />
              <Text style={styles.emptyText}>
                No hay {activeTab === 'ingresos' ? 'ingresos' : 'gastos'} registrados
              </Text>
            </View>
          }
        />

        {/* Add Button */}
        <TouchableOpacity
          testID="add-transaction-btn"
          style={[
            styles.addBtn,
            { backgroundColor: activeTab === 'ingresos' ? COLORS.success : COLORS.danger },
          ]}
          onPress={openModal}
        >
          <Ionicons name="add" size={28} color="#FFF" />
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
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  itemCard: {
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
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemConcepto: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  itemDate: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  itemNotas: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 2,
    fontStyle: 'italic',
  },
  categoryBadge: {
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryText: {
    fontSize: 10,
    color: COLORS.textLight,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  itemMonto: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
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
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
