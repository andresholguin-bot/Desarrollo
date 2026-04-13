# Billetera - App de Finanzas Personales

## Descripción
App móvil React Native/Expo de finanzas personales conectada a una API REST externa.

## API Externa
- **Base URL**: https://gastos.mzautobuss.com/api/v1/
- **Auth**: JWT en header "Authorization: Bearer {token}"

## Pantallas
1. **Login/Register** - Autenticación con tabs para alternar
2. **Dashboard** - Resumen financiero con últimos movimientos
3. **Transacciones** - Lista completa de ingresos y gastos

## Funcionalidades
- Login/Register con API real
- Token JWT guardado en AsyncStorage
- Dashboard con resumen financiero
- Crear ingresos y gastos
- Logout
- Persistencia de sesión
- Auto-logout en 401
- Pull to refresh
- Validación de formularios
- Formato de moneda colombiana (COP)

## Stack Técnico
- Frontend: Expo SDK 54 + Expo Router
- Backend: API REST externa (https://gastos.mzautobuss.com)
- Auth: JWT tokens
- Storage: AsyncStorage
- HTTP: Axios con interceptors
