const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, checkRole } = require('../middleware/auth');

// GET /api/categorias
router.get('/', verifyToken, async (req, res) => {
  try {
    const resCat = await db.query('SELECT * FROM categorias WHERE activo = true ORDER BY nombre ASC');
    res.json(resCat.rows);
  } catch (err) {
    console.error('Error al listar categorías:', err);
    res.status(500).json({ message: 'Error al listar categorías.' });
  }
});

// POST /api/categorias (Solo Admin)
router.post('/', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { nombre, descripcion } = req.body;
  if (!nombre) {
    return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
  }

  try {
    const checkDup = await db.query('SELECT id FROM categorias WHERE nombre = $1', [nombre.trim()]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe una categoría con este nombre.' });
    }

    const insertRes = await db.query(
      'INSERT INTO categorias (nombre, descripcion) VALUES ($1, $2) RETURNING *',
      [nombre.trim(), descripcion]
    );
    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Error al crear categoría:', err);
    res.status(500).json({ message: 'Error al crear categoría.' });
  }
});

// PUT /api/categorias/:id (Solo Admin)
router.put('/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, activo } = req.body;

  try {
    const checkDup = await db.query('SELECT id FROM categorias WHERE nombre = $1 AND id <> $2', [nombre.trim(), id]);
    if (checkDup.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe otra categoría con este nombre.' });
    }

    await db.query(
      'UPDATE categorias SET nombre = $1, descripcion = $2, activo = $3 WHERE id = $4',
      [nombre.trim(), descripcion, activo !== undefined ? activo : true, id]
    );
    res.json({ message: 'Categoría actualizada correctamente.' });
  } catch (err) {
    console.error('Error al actualizar categoría:', err);
    res.status(500).json({ message: 'Error al actualizar categoría.' });
  }
});

module.exports = router;
