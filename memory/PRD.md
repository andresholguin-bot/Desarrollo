# Billetera - App de Finanzas Personales

## Descripción
App móvil React Native/Expo de finanzas personales conectada a una API REST externa.

## API Externa
- **Base URL**: https://gastos.mzautobuss.com/api/v1/
- **Auth**: JWT en header "Authorization: Bearer {token}"

## Pantallas
1. **Login/Register** - Autenticación con tabs para alternar
2. **Dashboard** - Resumen financiero con últimos movimientos
3. **Transacciones (Movimientos)** - Lista completa de ingresos y gastos
4. **Deudas** - Lista de deudas con estado, saldos y barra de progreso

## Funcionalidades
- Login/Register con API real (mensaje simplificado al registrar)
- Token JWT guardado en AsyncStorage
- Dashboard con resumen financiero
- Crear ingresos y gastos
- Módulo de deudas completo (GET/POST /deudas)
- Pago de deudas desde gastos (toggle + selector de deudas activas)
- Selectores tipo lista para categorías y deudas (mejor UX móvil)
- Fechas con valor default = HOY en todos los formularios
- Validación: warning si monto > saldo de deuda seleccionada
- Logout y persistencia de sesión
- Auto-logout en 401
- Pull to refresh en todas las listas
- Bottom tabs más grandes (70px, iconos +4px) diferenciados del sistema

## Stack Técnico
- Frontend: Expo SDK 54 + Expo Router
- Backend: API REST externa (https://gastos.mzautobuss.com)
- Auth: JWT tokens
- Storage: AsyncStorage
- HTTP: Axios con interceptors
