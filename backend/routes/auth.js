const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { verifyToken, checkRole } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { usuario, clave } = req.body;

  if (!usuario || !clave) {
    return res.status(400).json({ message: 'Usuario y clave son obligatorios.' });
  }

  try {
    const userRes = await db.query('SELECT * FROM usuarios WHERE usuario = $1 AND activo = true', [usuario.trim().toLowerCase()]);
    
    if (userRes.rows.length === 0) {
      return res.status(401).json({ message: 'Usuario o contraseña incorrectos.' });
    }

    const user = userRes.rows[0];
    const validPassword = await bcrypt.compare(clave, user.clave);
    
    if (!validPassword) {
      return res.status(401).json({ message: 'Usuario o contraseña incorrectos.' });
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: user.id, usuario: user.usuario, nombre: user.nombre, rol: user.rol },
      process.env.JWT_SECRET || 'datasystems_secret_key_2026_xyz',
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        usuario: user.usuario,
        nombre: user.nombre,
        rol: user.rol
      }
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ message: 'Error interno del servidor.' });
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res) => {
  try {
    const userRes = await db.query('SELECT id, usuario, nombre, rol, activo, created_at FROM usuarios WHERE id = $1', [req.user.id]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }
    res.json(userRes.rows[0]);
  } catch (err) {
    console.error('Error al obtener usuario actual:', err);
    res.status(500).json({ message: 'Error al obtener datos del usuario.' });
  }
});

// Administrar usuarios (Solo para Administrador)
// GET /api/auth/usuarios
router.get('/usuarios', verifyToken, checkRole(['Administrador']), async (req, res) => {
  try {
    const usersRes = await db.query('SELECT id, usuario, nombre, rol, activo, created_at FROM usuarios ORDER BY nombre ASC');
    res.json(usersRes.rows);
  } catch (err) {
    console.error('Error al listar usuarios:', err);
    res.status(500).json({ message: 'Error al listar usuarios.' });
  }
});

// POST /api/auth/usuarios
router.post('/usuarios', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { usuario, nombre, clave, rol } = req.body;

  if (!usuario || !nombre || !clave || !rol) {
    return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
  }

  try {
    // Validar si usuario ya existe
    const checkUser = await db.query('SELECT id FROM usuarios WHERE usuario = $1', [usuario.trim().toLowerCase()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ message: 'El nombre de usuario ya está registrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedClave = await bcrypt.hash(clave, salt);

    const newUser = await db.query(
      'INSERT INTO usuarios (usuario, nombre, clave, rol) VALUES ($1, $2, $3, $4) RETURNING id, usuario, nombre, rol, activo',
      [usuario.trim().toLowerCase(), nombre.trim(), hashedClave, rol]
    );

    res.status(201).json(newUser.rows[0]);
  } catch (err) {
    console.error('Error al crear usuario:', err);
    res.status(500).json({ message: 'Error al registrar usuario.' });
  }
});

// PUT /api/auth/usuarios/:id
router.put('/usuarios/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  const { nombre, clave, rol, activo } = req.body;

  try {
    const userRes = await db.query('SELECT * FROM usuarios WHERE id = $1', [id]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    let queryText = 'UPDATE usuarios SET nombre = $1, rol = $2, activo = $3';
    let params = [nombre.trim(), rol, activo];

    if (clave && clave.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      const hashedClave = await bcrypt.hash(clave, salt);
      queryText += ', clave = $4 WHERE id = $5';
      params.push(hashedClave, id);
    } else {
      queryText += ' WHERE id = $4';
      params.push(id);
    }

    await db.query(queryText, params);
    res.json({ message: 'Usuario actualizado correctamente.' });
  } catch (err) {
    console.error('Error al actualizar usuario:', err);
    res.status(500).json({ message: 'Error al actualizar usuario.' });
  }
});

// DELETE /api/auth/usuarios/:id (O cambiar estado a inactivo)
router.delete('/usuarios/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ message: 'No puedes eliminarte a ti mismo.' });
  }

  try {
    // Para no romper la integridad referencial de movimientos de stock, desactivamos al usuario
    await db.query('UPDATE usuarios SET activo = false WHERE id = $1', [id]);
    res.json({ message: 'Usuario desactivado correctamente.' });
  } catch (err) {
    console.error('Error al eliminar usuario:', err);
    res.status(500).json({ message: 'Error al desactivar usuario.' });
  }
});

module.exports = router;
