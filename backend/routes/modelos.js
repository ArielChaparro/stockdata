const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, checkRole } = require('../middleware/auth');

// GET /api/modelos
router.get('/', verifyToken, async (req, res) => {
  try {
    const resMod = await db.query('SELECT * FROM modelos ORDER BY fabricante ASC, modelo ASC');
    res.json(resMod.rows);
  } catch (err) {
    console.error('Error al listar modelos:', err);
    res.status(500).json({ message: 'Error al listar modelos.' });
  }
});

// POST /api/modelos (Solo Admin)
router.post('/', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { modelo, fabricante, descripcion } = req.body;
  if (!modelo || !fabricante) {
    return res.status(400).json({ message: 'El modelo y el fabricante son obligatorios.' });
  }

  try {
    const checkDup = await db.query('SELECT id FROM modelos WHERE modelo = $1', [modelo.trim()]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe este modelo en el catálogo.' });
    }

    const insertRes = await db.query(
      'INSERT INTO modelos (modelo, fabricante, descripcion) VALUES ($1, $2, $3) RETURNING *',
      [modelo.trim(), fabricante.trim(), descripcion]
    );
    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Error al crear modelo:', err);
    res.status(500).json({ message: 'Error al crear modelo.' });
  }
});

// PUT /api/modelos/:id (Solo Admin)
router.put('/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  const { modelo, fabricante, descripcion } = req.body;

  try {
    const checkDup = await db.query('SELECT id FROM modelos WHERE modelo = $1 AND id <> $2', [modelo.trim(), id]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe otro equipo registrado con este nombre de modelo.' });
    }

    await db.query(
      'UPDATE modelos SET modelo = $1, fabricante = $2, descripcion = $3 WHERE id = $4',
      [modelo.trim(), fabricante.trim(), descripcion, id]
    );
    res.json({ message: 'Modelo actualizado correctamente.' });
  } catch (err) {
    console.error('Error al actualizar modelo:', err);
    res.status(500).json({ message: 'Error al actualizar modelo.' });
  }
});

// DELETE /api/modelos/:id (Solo Admin)
router.delete('/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;

  try {
    // La eliminación en cascada de repuesto_modelo se maneja por FK ON DELETE CASCADE
    await db.query('DELETE FROM modelos WHERE id = $1', [id]);
    res.json({ message: 'Modelo eliminado correctamente del catálogo.' });
  } catch (err) {
    console.error('Error al eliminar modelo:', err);
    res.status(500).json({ message: 'Error al eliminar modelo.' });
  }
});

module.exports = router;
