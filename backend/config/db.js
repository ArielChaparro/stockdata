const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'stock',
});

// Probar conexión y realizar inicialización automática
const connectDb = async () => {
  try {
    const client = await pool.connect();
    console.log('Conectado exitosamente a PostgreSQL');
    
    // Verificar si la base de datos está vacía (por ejemplo, si no existe la tabla usuarios)
    const res = await client.query(`
      SELECT EXISTS (
        SELECT FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename  = 'usuarios'
      );
    `);
    
    const tableExists = res.rows[0].exists;
    if (!tableExists) {
      console.log('Base de datos vacía detectada. Inicializando tablas y datos semilla...');
      
      const initSqlPath = path.join(__dirname, '../../database/init.sql');
      const seedSqlPath = path.join(__dirname, '../../database/seed.sql');
      
      if (fs.existsSync(initSqlPath)) {
        const initSql = fs.readFileSync(initSqlPath, 'utf8');
        await client.query(initSql);
        console.log('Tablas y esquemas de base de datos creados.');
      } else {
        console.warn(`No se encontró el archivo init.sql en la ruta: ${initSqlPath}`);
      }
      
      if (fs.existsSync(seedSqlPath)) {
        const seedSql = fs.readFileSync(seedSqlPath, 'utf8');
        await client.query(seedSql);
        console.log('Datos semilla y cuentas de usuario creados exitosamente.');
      } else {
        console.warn(`No se encontró el archivo seed.sql en la ruta: ${seedSqlPath}`);
      }
    } else {
      console.log('Tablas detectadas en la base de datos. Saltando inicialización.');
    }
    
    client.release();
  } catch (err) {
    console.error('Error crítico al conectar a la base de datos PostgreSQL:', err.message);
    console.error('Por favor, asegúrate de que PostgreSQL está activo y de que las credenciales en .env son correctas.');
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  connectDb
};
