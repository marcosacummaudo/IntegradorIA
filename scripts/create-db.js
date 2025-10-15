// scripts/create-db.js
// Crea la base de datos definida en .env si no existe

const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

async function ensureDatabaseExists() {
  const targetDbName = process.env.DB_NAME;
  if (!targetDbName) {
    console.error('DB_NAME no está definido en .env');
    process.exit(1);
  }

  const connectionConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: 'postgres'
  };

  const adminClient = new Client(connectionConfig);

  try {
    await adminClient.connect();

    const existsResult = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDbName]
    );

    if (existsResult.rowCount > 0) {
      console.log(`La base de datos "${targetDbName}" ya existe.`);
      return;
    }

    // Crear base de datos
    // Nota: no existe IF NOT EXISTS en CREATE DATABASE; por eso validamos antes
    await adminClient.query(`CREATE DATABASE "${targetDbName}"`);
    console.log(`Base de datos "${targetDbName}" creada correctamente.`);
  } catch (error) {
    console.error('Error creando la base de datos:', error.message);
    process.exitCode = 1;
  } finally {
    await adminClient.end();
  }
}

ensureDatabaseExists().then(() => process.exit());


