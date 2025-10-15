# 🛍️ Sistema E-Commerce - Base de Datos

Sistema completo de base de datos para e-commerce desarrollado con Node.js, Sequelize y PostgreSQL.

## 📋 Características

- ✅ 5 modelos con relaciones completas
- ✅ Validaciones y enums
- ✅ Encriptación de contraseñas (bcrypt)
- ✅ Soft delete en usuarios (paranoid)
- ✅ Transacciones para órdenes
- ✅ Paginación en listados
- ✅ Búsqueda y filtros (productos)
- ✅ Gestión de inventario

## 🛠️ Tecnologías

- Node.js
- Sequelize ORM
- PostgreSQL
- bcrypt, dotenv, uuid

## 📦 Instalación

1. Clonar este repositorio
2. Instalar dependencias: `npm install`
3. Configurar PostgreSQL y crear la base (o usar `npm run db:create`)
4. Configurar variables de entorno (`.env`)
5. Ejecutar pruebas: `npm test`

## 🔧 Configuración

Revisá `.env.example` para ver las variables requeridas.

## 📁 Estructura del Proyecto

```
config/          # Configuración de BD
models/          # Modelos y relaciones
services/        # Lógica de negocio (usuarios, productos, órdenes)
scripts/         # Scripts utilitarios y verificación
test.js          # Pruebas end-to-end
```

## 🚀 Scripts disponibles

- npm run db:create → crea la base definida en `.env`
- npm run db:verify → verifica modelos y relaciones
- npm run verify:userService → pruebas de servicio de usuarios
- npm run verify:productService → pruebas de servicio de productos
- npm run verify:orderService → pruebas de servicio de órdenes
- npm run verify:integration → prueba integral v1
- npm run verify:integration2 → prueba integral v2
- npm test → corre `test.js`

## 📝 Licencia

MIT


