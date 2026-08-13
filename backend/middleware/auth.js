const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Acceso denegado. Token no proporcionado.' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'datasystems_secret_key_2026_xyz');
    req.user = verified;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Token inválido o expirado.' });
  }
};

const checkRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Usuario no autenticado.' });
    }
    if (!roles.includes(req.user.rol)) {
      return res.status(403).json({ message: 'Acceso restringido: no tienes permisos suficientes para realizar esta acción.' });
    }
    next();
  };
};

module.exports = { verifyToken, checkRole };
