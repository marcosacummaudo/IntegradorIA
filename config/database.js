// config/database.js

/**
 * Configuración de la conexión a PostgreSQL usando Sequelize
 * Este archivo configura la instancia principal de Sequelize que será
 * utilizada por todos los modelos del sistema.
 */

const { Sequelize } = require('sequelize');
require('dotenv').config();

/**
 * Instancia de Sequelize configurada con PostgreSQL
 * 
 * Configuraciones importantes:
 * - dialect: PostgreSQL
 * - pool: configuración del pool de conexiones para mejor rendimiento
 * - logging: deshabilitado en desarrollo para limpiar console
 */
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    
    // Configuración del pool de conexiones
    pool: {
      max: parseInt(process.env.DB_POOL_MAX) || 5,      // Máximo de conexiones
      min: parseInt(process.env.DB_POOL_MIN) || 0,      // Mínimo de conexiones
      acquire: parseInt(process.env.DB_POOL_ACQUIRE) || 30000,  // Tiempo máximo para adquirir conexión
      idle: parseInt(process.env.DB_POOL_IDLE) || 10000         // Tiempo máximo inactivo antes de liberar
    },
    
    // Deshabilitar logging de queries SQL (opcional)
    logging: false,
    
    // Zona horaria
    timezone: '-03:00' // Ajustar según tu zona horaria
  }
);

/**
 * Función para probar la conexión a la base de datos
 * Útil para verificar que la configuración es correcta
 */
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a PostgreSQL establecida correctamente');
    return true;
  } catch (error) {
    console.error('❌ Error al conectar con PostgreSQL:', error.message);
    return false;
  }
}

module.exports = {
  sequelize,
  testConnection
};


