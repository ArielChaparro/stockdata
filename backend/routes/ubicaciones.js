const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, checkRole } = require('../middleware/auth');

// Helper para obtener o crear una ubicación (relación estante-sección)
const getOrCreateUbicacion = async (estanteId, seccionId, client = db) => {
  const estanteRes = await client.query('SELECT nombre FROM estantes WHERE id = $1', [estanteId]);
  const seccionRes = await client.query('SELECT nombre FROM secciones WHERE id = $1 AND estante_id = $2', [seccionId, estanteId]);
  
  if (estanteRes.rows.length === 0 || seccionRes.rows.length === 0) {
    throw new Error('Estante o Sección seleccionada no válida.');
  }

  const estanteNombre = estanteRes.rows[0].nombre;
  const seccionNombre = seccionRes.rows[0].nombre;

  // Formatear código (Ej: "Estante 1" + "A" -> "E1-A")
  const estanteNum = estanteNombre.replace(/[^0-9]/g, '') || estanteNombre.substring(0, 3).toUpperCase();
  const codigoUbicacion = `E${estanteNum}-${seccionNombre.toUpperCase()}`;
  const descripcion = `${estanteNombre} - Sección ${seccionNombre}`;

  // Buscar ubicación
  const ubiRes = await client.query(
    'SELECT id FROM ubicaciones WHERE estante_id = $1 AND seccion_id = $2',
    [estanteId, seccionId]
  );

  if (ubiRes.rows.length > 0) {
    return ubiRes.rows[0].id;
  }

  // Si no existe, crearla
  const insertRes = await client.query(
    'INSERT INTO ubicaciones (estante_id, seccion_id, codigo_ubicacion, descripcion) VALUES ($1, $2, $3, $4) RETURNING id',
    [estanteId, seccionId, codigoUbicacion, descripcion]
  );
  return insertRes.rows[0].id;
};

// --- RUTAS DE ESTANTES ---

// GET /api/ubicaciones/estantes
router.get('/estantes', verifyToken, async (req, res) => {
  try {
    const estantes = await db.query('SELECT * FROM estantes WHERE activo = true ORDER BY nombre ASC');
    res.json(estantes.rows);
  } catch (err) {
    console.error('Error al listar estantes:', err);
    res.status(500).json({ message: 'Error al listar estantes.' });
  }
});

// POST /api/ubicaciones/estantes (Solo Admin)
router.post('/estantes', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { nombre, descripcion } = req.body;
  if (!nombre) {
    return res.status(400).json({ message: 'El nombre del estante es obligatorio.' });
  }

  try {
    // Validar duplicado
    const checkDup = await db.query('SELECT id FROM estantes WHERE nombre = $1', [nombre.trim()]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe un estante con este nombre.' });
    }

    const insertRes = await db.query(
      'INSERT INTO estantes (nombre, descripcion) VALUES ($1, $2) RETURNING *',
      [nombre.trim(), descripcion]
    );
    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Error al crear estante:', err);
    res.status(500).json({ message: 'Error al crear estante.' });
  }
});

// PUT /api/ubicaciones/estantes/:id (Solo Admin)
router.put('/estantes/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, activo } = req.body;

  try {
    const checkDup = await db.query('SELECT id FROM estantes WHERE nombre = $1 AND id <> $2', [nombre.trim(), id]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe otro estante con este nombre.' });
    }

    await db.query(
      'UPDATE estantes SET nombre = $1, descripcion = $2, activo = $3 WHERE id = $4',
      [nombre.trim(), descripcion, activo !== undefined ? activo : true, id]
    );

    res.json({ message: 'Estante actualizado correctamente.' });
  } catch (err) {
    console.error('Error al actualizar estante:', err);
    res.status(500).json({ message: 'Error al actualizar estante.' });
  }
});

// --- RUTAS DE SECCIONES ---

// GET /api/ubicaciones/secciones
router.get('/secciones', verifyToken, async (req, res) => {
  try {
    const secciones = await db.query(`
      SELECT s.*, e.nombre as estante_nombre 
      FROM secciones s 
      JOIN estantes e ON s.estante_id = e.id 
      WHERE s.activo = true AND e.activo = true 
      ORDER BY e.nombre ASC, s.nombre ASC
    `);
    res.json(secciones.rows);
  } catch (err) {
    console.error('Error al listar secciones:', err);
    res.status(500).json({ message: 'Error al listar secciones.' });
  }
});

// GET /api/ubicaciones/estantes/:estante_id/secciones
router.get('/estantes/:estante_id/secciones', verifyToken, async (req, res) => {
  const { estante_id } = req.params;
  try {
    const secciones = await db.query(
      'SELECT * FROM secciones WHERE estante_id = $1 AND activo = true ORDER BY nombre ASC',
      [estante_id]
    );
    res.json(secciones.rows);
  } catch (err) {
    console.error('Error al obtener secciones del estante:', err);
    res.status(500).json({ message: 'Error al obtener secciones del estante.' });
  }
});

// POST /api/ubicaciones/secciones (Solo Admin)
router.post('/secciones', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { estante_id, nombre, descripcion } = req.body;
  if (!estante_id || !nombre) {
    return res.status(400).json({ message: 'El estante y el nombre de sección son obligatorios.' });
  }

  try {
    // Validar duplicado en el mismo estante
    const checkDup = await db.query(
      'SELECT id FROM secciones WHERE estante_id = $1 AND nombre = $2',
      [estante_id, nombre.trim().toUpperCase()]
    );
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Este estante ya contiene una sección con ese nombre.' });
    }

    const insertRes = await db.query(
      'INSERT INTO secciones (estante_id, nombre, descripcion) VALUES ($1, $2, $3) RETURNING *',
      [estante_id, nombre.trim().toUpperCase(), descripcion]
    );

    // Auto crear la ubicación correspondiente en la tabla 'ubicaciones'
    await getOrCreateUbicacion(estante_id, insertRes.rows[0].id);

    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Error al crear sección:', err);
    res.status(500).json({ message: 'Error al crear sección.' });
  }
});

// PUT /api/ubicaciones/secciones/:id (Solo Admin)
router.put('/secciones/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  const { estante_id, nombre, descripcion, activo } = req.body;

  try {
    const checkDup = await db.query(
      'SELECT id FROM secciones WHERE estante_id = $1 AND nombre = $2 AND id <> $3',
      [estante_id, nombre.trim().toUpperCase(), id]
    );
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe otra sección con ese nombre en este estante.' });
    }

    await db.query(
      'UPDATE secciones SET estante_id = $1, nombre = $2, descripcion = $3, activo = $4 WHERE id = $5',
      [estante_id, nombre.trim().toUpperCase(), descripcion, activo !== undefined ? activo : true, id]
    );

    // Actualizar o crear la ubicación correspondiente
    if (activo !== false) {
      await getOrCreateUbicacion(estante_id, id);
    }

    res.json({ message: 'Sección actualizada correctamente.' });
  } catch (err) {
    console.error('Error al actualizar sección:', err);
    res.status(500).json({ message: 'Error al actualizar sección.' });
  }
});

// --- RUTAS DE UBICACIONES GENERALES ---

// GET /api/ubicaciones
router.get('/', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT u.id, u.codigo_ubicacion, u.descripcion, 
             e.nombre as estante_nombre, e.id as estante_id,
             s.nombre as seccion_nombre, s.id as seccion_id
      FROM ubicaciones u
      JOIN estantes e ON u.estante_id = e.id
      JOIN secciones s ON u.seccion_id = s.id
      WHERE e.activo = true AND s.activo = true
      ORDER BY e.nombre ASC, s.nombre ASC
    `;
    const ubicaciones = await db.query(query);
    res.json(ubicaciones.rows);
  } catch (err) {
    console.error('Error al listar ubicaciones:', err);
    res.status(500).json({ message: 'Error al obtener ubicaciones.' });
  }
});

module.exports = {
  router,
  getOrCreateUbicacion
};
