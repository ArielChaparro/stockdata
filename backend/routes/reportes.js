const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// GET /api/reportes/dashboard
router.get('/dashboard', verifyToken, async (req, res) => {
  try {
    // 1. Métricas Generales (Cards)
    const metricsQuery = `
      SELECT 
        COUNT(*) as total_repuestos,
        COALESCE(SUM(CASE WHEN stock > stock_minimo AND stock > 0 THEN 1 ELSE 0 END), 0) as disponibles,
        COALESCE(SUM(CASE WHEN stock <= stock_minimo AND stock > 0 THEN 1 ELSE 0 END), 0) as stock_bajo,
        COALESCE(SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END), 0) as sin_stock,
        COUNT(DISTINCT ubicacion_id) as ubicaciones_utilizadas
      FROM repuestos
    `;
    const metricsRes = await db.query(metricsQuery);
    const metrics = metricsRes.rows[0];

    // 2. Repuestos por Categoría (Gráfico)
    const categoryQuery = `
      SELECT c.nombre as name, COUNT(r.id) as value
      FROM repuestos r
      JOIN categorias c ON r.categoria_id = c.id
      GROUP BY c.nombre
      ORDER BY value DESC
    `;
    const categoryRes = await db.query(categoryQuery);

    // 3. Repuestos por Estante (Gráfico)
    const shelfQuery = `
      SELECT e.nombre as name, COUNT(r.id) as value
      FROM repuestos r
      JOIN ubicaciones u ON r.ubicacion_id = u.id
      JOIN estantes e ON u.estante_id = e.id
      GROUP BY e.nombre
      ORDER BY value DESC
    `;
    const shelfRes = await db.query(shelfQuery);

    // 4. Repuestos con stock bajo
    const lowStockQuery = `
      SELECT id, codigo_parte, nombre, stock, stock_minimo, estado
      FROM repuestos
      WHERE stock <= stock_minimo OR estado = 'Stock bajo' OR estado = 'Sin stock'
      ORDER BY stock ASC
      LIMIT 10
    `;
    const lowStockRes = await db.query(lowStockQuery);

    // 5. Repuestos por ubicación detallado
    const locationQuery = `
      SELECT u.codigo_ubicacion as name, COUNT(r.id) as value
      FROM repuestos r
      JOIN ubicaciones u ON r.ubicacion_id = u.id
      GROUP BY u.codigo_ubicacion
      ORDER BY value DESC
      LIMIT 10
    `;
    const locationRes = await db.query(locationQuery);

    res.json({
      tarjetas: {
        total: parseInt(metrics.total_repuestos),
        disponibles: parseInt(metrics.disponibles),
        stockBajo: parseInt(metrics.stock_bajo),
        sinStock: parseInt(metrics.sin_stock),
        ubicacionesUsadas: parseInt(metrics.ubicaciones_utilizadas)
      },
      graficos: {
        porCategoria: categoryRes.rows.map(row => ({ name: row.name, value: parseInt(row.value) })),
        porEstante: shelfRes.rows.map(row => ({ name: row.name, value: parseInt(row.value) })),
        porUbicacion: locationRes.rows.map(row => ({ name: row.name, value: parseInt(row.value) })),
        stockBajoDetalle: lowStockRes.rows.map(row => ({
          id: row.id,
          codigo_parte: row.codigo_parte,
          nombre: row.nombre,
          stock: row.stock,
          stock_minimo: row.stock_minimo,
          estado: row.estado
        }))
      }
    });

  } catch (err) {
    console.error('Error al cargar datos del dashboard:', err);
    res.status(500).json({ message: 'Error al cargar estadísticas del dashboard.' });
  }
});

// GET /api/reportes/inventario-general
router.get('/inventario-general', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT r.codigo_parte, r.nombre, c.nombre as categoria, r.fabricante, 
             r.stock, r.stock_minimo, r.estado, 
             e.nombre as estante, s.nombre as seccion, u.codigo_ubicacion,
             (
               SELECT STRING_AGG(m.modelo, ', ') 
               FROM repuesto_modelo rm 
               JOIN modelos m ON rm.modelo_id = m.id 
               WHERE rm.repuesto_id = r.id
             ) as modelos
      FROM repuestos r
      LEFT JOIN categorias c ON r.categoria_id = c.id
      LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
      LEFT JOIN estantes e ON u.estante_id = e.id
      LEFT JOIN secciones s ON u.seccion_id = s.id
      ORDER BY e.nombre ASC, s.nombre ASC, r.codigo_parte ASC
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Error en reporte de inventario general:', err);
    res.status(500).json({ message: 'Error al generar reporte de inventario general.' });
  }
});

// GET /api/reportes/repuestos-por-ubicacion
router.get('/repuestos-por-ubicacion', verifyToken, async (req, res) => {
  const { estante_id } = req.query;
  try {
    let query = `
      SELECT r.codigo_parte, r.nombre, r.stock, r.estado,
             e.nombre as estante, s.nombre as seccion, u.codigo_ubicacion
      FROM repuestos r
      JOIN ubicaciones u ON r.ubicacion_id = u.id
      JOIN estantes e ON u.estante_id = e.id
      JOIN secciones s ON u.seccion_id = s.id
      WHERE e.activo = true AND s.activo = true
    `;
    const params = [];
    if (estante_id) {
      query += ` AND e.id = $1`;
      params.push(estante_id);
    }
    query += ` ORDER BY e.nombre ASC, s.nombre ASC, r.codigo_parte ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error en reporte de repuestos por ubicación:', err);
    res.status(500).json({ message: 'Error al generar reporte por ubicación.' });
  }
});

// GET /api/reportes/repuestos-sin-ubicacion
router.get('/repuestos-sin-ubicacion', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT r.codigo_parte, r.nombre, r.stock, r.estado, c.nombre as categoria
      FROM repuestos r
      LEFT JOIN categorias c ON r.categoria_id = c.id
      WHERE r.ubicacion_id IS NULL
      ORDER BY r.codigo_parte ASC
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Error en reporte de repuestos sin ubicación:', err);
    res.status(500).json({ message: 'Error al generar reporte sin ubicación.' });
  }
});

module.exports = router;
