const express = require('express');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const db = require('../config/db');
const { verifyToken, checkRole } = require('../middleware/auth');
const { getOrCreateUbicacion } = require('./ubicaciones');

// Configuración de Multer para carga de archivos Excel/CSV temporales
const upload = multer({ storage: multer.memoryStorage() });

// --- RUTA DE BÚSQUEDA Y FILTRADO ---

// GET /api/repuestos
router.get('/', verifyToken, async (req, res) => {
  const { query, codigo_parte, nombre, modelo_id, estante_id, seccion_id, estado } = req.query;

  try {
    let sql = `
      SELECT r.*, c.nombre as categoria_nombre, 
             e.id as estante_id, e.nombre as estante_nombre,
             s.id as seccion_id, s.nombre as seccion_nombre,
             u.codigo_ubicacion,
             (
               SELECT STRING_AGG(m.modelo, ', ') 
               FROM repuesto_modelo rm 
               JOIN modelos m ON rm.modelo_id = m.id 
               WHERE rm.repuesto_id = r.id
             ) as modelos_compatibles
      FROM repuestos r
      LEFT JOIN categorias c ON r.categoria_id = c.id
      LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
      LEFT JOIN estantes e ON u.estante_id = e.id
      LEFT JOIN secciones s ON u.seccion_id = s.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    // Búsqueda inteligente (cuadro de búsqueda única)
    if (query && query.trim() !== '') {
      const searchTerm = `%${query.trim()}%`;
      sql += ` AND (
        r.codigo_parte ILIKE $${paramIndex} OR 
        r.nombre ILIKE $${paramIndex} OR 
        r.descripcion ILIKE $${paramIndex} OR 
        r.observaciones ILIKE $${paramIndex} OR
        r.id IN (
          SELECT rm.repuesto_id 
          FROM repuesto_modelo rm 
          JOIN modelos m ON rm.modelo_id = m.id 
          WHERE m.modelo ILIKE $${paramIndex}
        )
      )`;
      params.push(searchTerm);
      paramIndex++;
    }

    // Filtros específicos
    if (codigo_parte && codigo_parte.trim() !== '') {
      sql += ` AND r.codigo_parte ILIKE $${paramIndex}`;
      params.push(`%${codigo_parte.trim()}%`);
      paramIndex++;
    }

    if (nombre && nombre.trim() !== '') {
      sql += ` AND r.nombre ILIKE $${paramIndex}`;
      params.push(`%${nombre.trim()}%`);
      paramIndex++;
    }

    if (modelo_id) {
      sql += ` AND r.id IN (SELECT repuesto_id FROM repuesto_modelo WHERE modelo_id = $${paramIndex})`;
      params.push(modelo_id);
      paramIndex++;
    }

    if (estante_id) {
      sql += ` AND u.estante_id = $${paramIndex}`;
      params.push(estante_id);
      paramIndex++;
    }

    if (seccion_id) {
      sql += ` AND u.seccion_id = $${paramIndex}`;
      params.push(seccion_id);
      paramIndex++;
    }

    if (estado && estado !== 'Todos') {
      sql += ` AND r.estado = $${paramIndex}`;
      params.push(estado);
      paramIndex++;
    }

    sql += ` ORDER BY r.codigo_parte ASC`;

    const repuestos = await db.query(sql, params);
    res.json(repuestos.rows);
  } catch (err) {
    console.error('Error al buscar repuestos:', err);
    res.status(500).json({ message: 'Error en la búsqueda de repuestos.' });
  }
});

// GET /api/repuestos/:id
router.get('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT r.*, c.nombre as categoria_nombre, 
             e.id as estante_id, e.nombre as estante_nombre,
             s.id as seccion_id, s.nombre as seccion_nombre,
             u.codigo_ubicacion
      FROM repuestos r
      LEFT JOIN categorias c ON r.categoria_id = c.id
      LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
      LEFT JOIN estantes e ON u.estante_id = e.id
      LEFT JOIN secciones s ON u.seccion_id = s.id
      WHERE r.id = $1
    `;
    const resRep = await db.query(query, [id]);
    
    if (resRep.rows.length === 0) {
      return res.status(404).json({ message: 'Repuesto no encontrado.' });
    }

    const repuesto = resRep.rows[0];

    // Obtener modelos compatibles
    const modelsQuery = `
      SELECT m.* 
      FROM modelos m
      JOIN repuesto_modelo rm ON m.id = rm.modelo_id
      WHERE rm.repuesto_id = $1
      ORDER BY m.fabricante ASC, m.modelo ASC
    `;
    const modelsRes = await db.query(modelsQuery, [id]);
    repuesto.modelos = modelsRes.rows;

    // Obtener historial de movimientos
    const movementsQuery = `
      SELECT m.*, u.nombre as usuario_nombre
      FROM movimientos_stock m
      LEFT JOIN usuarios u ON m.usuario_id = u.id
      WHERE m.repuesto_id = $1
      ORDER BY m.fecha DESC
    `;
    const movementsRes = await db.query(movementsQuery, [id]);
    repuesto.movimientos = movementsRes.rows;

    res.json(repuesto);
  } catch (err) {
    console.error('Error al obtener detalle del repuesto:', err);
    res.status(500).json({ message: 'Error al cargar detalle del repuesto.' });
  }
});

// --- OPERACIONES CRUD ---

// POST /api/repuestos (Solo Admin/Técnico)
router.post('/', verifyToken, checkRole(['Administrador', 'Técnico']), async (req, res) => {
  const {
    codigo_parte, nombre, descripcion, categoria_id, fabricante,
    stock, stock_minimo, estante_id, seccion_id, observaciones, modelos_ids
  } = req.body;

  if (!codigo_parte || !nombre || stock === undefined || !estante_id || !seccion_id) {
    return res.status(400).json({ message: 'Los campos Código, Nombre, Stock, Estante y Sección son obligatorios.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Validar código duplicado
    const checkDup = await client.query('SELECT id FROM repuestos WHERE codigo_parte = $1', [codigo_parte.trim()]);
    if (checkDup.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'El código de parte ya está registrado.' });
    }

    // Resolver ubicación
    const ubicacion_id = await getOrCreateUbicacion(estante_id, seccion_id, client);

    // Calcular estado inicial basado en stock y stock mínimo
    let estado = 'Disponible';
    const sVal = parseInt(stock);
    const smVal = parseInt(stock_minimo || 0);
    if (sVal === 0) estado = 'Sin stock';
    else if (sVal <= smVal) estado = 'Stock bajo';

    const insertQuery = `
      INSERT INTO repuestos (
        codigo_parte, nombre, descripcion, categoria_id, fabricante, 
        stock, stock_minimo, estado, ubicacion_id, observaciones
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id
    `;
    const resInsert = await client.query(insertQuery, [
      codigo_parte.trim().toUpperCase(), nombre.trim(), descripcion, 
      categoria_id || null, fabricante, sVal, smVal, estado, ubicacion_id, observaciones
    ]);
    const repuesto_id = resInsert.rows[0].id;

    // Relacionar modelos compatibles
    if (modelos_ids && Array.isArray(modelos_ids)) {
      for (const modelo_id of modelos_ids) {
        await client.query('INSERT INTO repuesto_modelo (repuesto_id, modelo_id) VALUES ($1, $2)', [repuesto_id, modelo_id]);
      }
    }

    // Registrar movimiento inicial de Entrada
    await client.query(`
      INSERT INTO movimientos_stock (repuesto_id, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id)
      VALUES ($1, 'Entrada', $2, 0, $2, 'Registro de stock inicial', $3)
    `, [repuesto_id, sVal, req.user.id]);

    await client.query('COMMIT');
    res.status(201).json({ id: repuesto_id, message: 'Repuesto registrado exitosamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error al registrar repuesto:', err);
    res.status(500).json({ message: 'Error al registrar repuesto.' });
  } finally {
    client.release();
  }
});

// PUT /api/repuestos/:id (Solo Admin/Técnico)
router.put('/:id', verifyToken, checkRole(['Administrador', 'Técnico']), async (req, res) => {
  const { id } = req.params;
  const {
    codigo_parte, nombre, descripcion, categoria_id, fabricante,
    stock_minimo, estante_id, seccion_id, observaciones, modelos_ids, estado
  } = req.body;

  // ¡Nota! Excluimos el stock del cuerpo del PUT para evitar cambios directos sin movimiento auditado.

  if (!codigo_parte || !nombre || !estante_id || !seccion_id) {
    return res.status(400).json({ message: 'Los campos Código, Nombre, Estante y Sección son obligatorios.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Validar duplicado
    const checkDup = await client.query('SELECT id FROM repuestos WHERE codigo_parte = $1 AND id <> $2', [codigo_parte.trim(), id]);
    if (checkDup.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Ya existe otro repuesto registrado con ese código de parte.' });
    }

    // Obtener stock actual para actualizar el estado correctamente
    const currentRes = await client.query('SELECT stock FROM repuestos WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Repuesto no encontrado.' });
    }
    const currentStock = currentRes.rows[0].stock;

    // Calcular estado
    let calculatedEstado = estado || 'Disponible';
    if (calculatedEstado !== 'En reparación' && calculatedEstado !== 'Obsoleto') {
      const smVal = parseInt(stock_minimo || 0);
      if (currentStock === 0) calculatedEstado = 'Sin stock';
      else if (currentStock <= smVal) calculatedEstado = 'Stock bajo';
      else calculatedEstado = 'Disponible';
    }

    // Resolver ubicación
    const ubicacion_id = await getOrCreateUbicacion(estante_id, seccion_id, client);

    const updateQuery = `
      UPDATE repuestos SET
        codigo_parte = $1, nombre = $2, descripcion = $3, categoria_id = $4, 
        fabricante = $5, stock_minimo = $6, estado = $7, ubicacion_id = $8, observaciones = $9
      WHERE id = $10
    `;
    await client.query(updateQuery, [
      codigo_parte.trim().toUpperCase(), nombre.trim(), descripcion, categoria_id || null,
      fabricante, parseInt(stock_minimo || 0), calculatedEstado, ubicacion_id, observaciones, id
    ]);

    // Actualizar relaciones de modelos compatibles (reemplazo completo)
    await client.query('DELETE FROM repuesto_modelo WHERE repuesto_id = $1', [id]);
    if (modelos_ids && Array.isArray(modelos_ids)) {
      for (const modelo_id of modelos_ids) {
        await client.query('INSERT INTO repuesto_modelo (repuesto_id, modelo_id) VALUES ($1, $2)', [id, modelo_id]);
      }
    }

    await client.query('COMMIT');
    res.json({ message: 'Repuesto actualizado correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error al actualizar repuesto:', err);
    res.status(500).json({ message: 'Error al actualizar repuesto.' });
  } finally {
    client.release();
  }
});

// DELETE /api/repuestos/:id (Solo Admin)
router.delete('/:id', verifyToken, checkRole(['Administrador']), async (req, res) => {
  const { id } = req.params;
  try {
    // La cascada se encarga de eliminar en repuesto_modelo y movimientos_stock debido a la restricción ON DELETE CASCADE
    await db.query('DELETE FROM repuestos WHERE id = $1', [id]);
    res.json({ message: 'Repuesto eliminado del sistema.' });
  } catch (err) {
    console.error('Error al eliminar repuesto:', err);
    res.status(500).json({ message: 'Error al eliminar repuesto.' });
  }
});

// --- RUTA DE MOVIMIENTOS DE STOCK (AUDITORÍA Y CONTROL) ---

// POST /api/repuestos/:id/movimientos (Solo Admin y Técnico)
router.post('/:id/movimientos', verifyToken, checkRole(['Administrador', 'Técnico']), async (req, res) => {
  const { id } = req.params;
  const { tipo_movimiento, cantidad, motivo } = req.body;

  if (!tipo_movimiento || cantidad === undefined || parseInt(cantidad) <= 0) {
    return res.status(400).json({ message: 'El tipo de movimiento y una cantidad positiva son obligatorios.' });
  }

  const cantVal = parseInt(cantidad);
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Obtener repuesto y stock actual
    const repRes = await client.query('SELECT stock, stock_minimo, estado FROM repuestos WHERE id = $1', [id]);
    if (repRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Repuesto no encontrado.' });
    }

    const { stock, stock_minimo, estado } = repRes.rows[0];
    let nuevoStock = stock;

    if (tipo_movimiento === 'Entrada') {
      nuevoStock = stock + cantVal;
    } else if (tipo_movimiento === 'Salida') {
      if (stock < cantVal) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: `Stock insuficiente. Stock actual disponible: ${stock}.` });
      }
      nuevoStock = stock - cantVal;
    } else if (tipo_movimiento === 'Ajuste') {
      // En un ajuste la cantidad enviada en el body pasa a ser directamente el stock nuevo o se le suma/resta?
      // Vamos a permitir establecer directamente el nuevo stock (cantidad = stock deseado)
      // O hacer un ajuste relativo. Lo ideal para "ajuste" según la especificación:
      // "Ajuste permitir corregir diferencias de inventario."
      // Haremos un ajuste relativo pasando cantidad (pueden ser negativos o positivos).
      // Pero como el req.body exige cantidad positiva, permitamos que envíe "cantidad_ajustada" (nuevo stock).
      // Vamos a soportar cantidad como el NUEVO stock absoluto en el caso de Ajuste, o cantidad relativa.
      // Especifiquemos: para Ajuste, `cantidad` es el NUEVO stock absoluto deseado.
      nuevoStock = cantVal;
    } else {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Tipo de movimiento no válido. Debe ser Entrada, Salida o Ajuste.' });
    }

    // Calcular nuevo estado
    let nuevoEstado = estado;
    if (nuevoEstado !== 'En reparación' && nuevoEstado !== 'Obsoleto') {
      if (nuevoStock === 0) nuevoEstado = 'Sin stock';
      else if (nuevoStock <= stock_minimo) nuevoEstado = 'Stock bajo';
      else nuevoEstado = 'Disponible';
    }

    // Calcular cambio neto para el historial
    const cambioNeto = nuevoStock - stock;

    // Actualizar stock en repuestos
    await client.query(
      'UPDATE repuestos SET stock = $1, estado = $2 WHERE id = $3',
      [nuevoStock, nuevoEstado, id]
    );

    // Registrar historial de movimientos
    await client.query(`
      INSERT INTO movimientos_stock (repuesto_id, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [id, tipo_movimiento, cambioNeto, stock, nuevoStock, motivo || `Movimiento de ${tipo_movimiento}`, req.user.id]);

    await client.query('COMMIT');
    res.json({ stock: nuevoStock, estado: nuevoEstado, message: 'Movimiento registrado correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error al registrar movimiento de stock:', err);
    res.status(500).json({ message: 'Error al registrar el movimiento.' });
  } finally {
    client.release();
  }
});

// --- RUTA DE IMPORTACIÓN DE EXCEL/CSV ---

// POST /api/repuestos/importar (Solo Admin)
router.post('/importar', verifyToken, checkRole(['Administrador']), upload.single('archivo'), async (req, res) => {
  const { confirmar } = req.body; // 'true' para guardar en BD, 'false' para sólo vista previa
  const shouldConfirm = confirmar === 'true';

  if (!req.file) {
    return res.status(400).json({ message: 'Por favor, sube un archivo Excel o CSV.' });
  }

  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawData = xlsx.utils.sheet_to_json(worksheet);

    if (rawData.length === 0) {
      return res.status(400).json({ message: 'El archivo Excel está vacío.' });
    }

    // Obtener catálogos existentes para verificación y mapeo rápido
    const estantesRes = await db.query('SELECT * FROM estantes WHERE activo = true');
    const seccionesRes = await db.query('SELECT * FROM secciones WHERE activo = true');
    const categoriasRes = await db.query('SELECT * FROM categorias WHERE activo = true');
    const modelosRes = await db.query('SELECT * FROM modelos');

    const estantesMap = new Map(estantesRes.rows.map(e => [e.nombre.toLowerCase().trim(), e.id]));
    const seccionesMap = new Map(seccionesRes.rows.map(s => [`${s.estante_id}-${s.nombre.toLowerCase().trim()}`, s.id]));
    const categoriasMap = new Map(categoriasRes.rows.map(c => [c.nombre.toLowerCase().trim(), c.id]));
    const modelosMap = new Map(modelosRes.rows.map(m => [m.modelo.toLowerCase().trim(), m.id]));

    // Obtener códigos de parte existentes para verificar duplicados en BD
    const existingCodesRes = await db.query('SELECT codigo_parte FROM repuestos');
    const existingCodesSet = new Set(existingCodesRes.rows.map(r => r.codigo_parte.toUpperCase().trim()));

    const listRegistros = [];
    let validCount = 0;
    let errorCount = 0;

    // Set temporal para detectar códigos duplicados DENTRO del mismo archivo Excel
    const fileCodesSet = new Set();

    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      const errors = [];
      
      const codigo_parte = row['Código de parte'] || row['codigo_parte'] || row['Código'] || '';
      const nombre = row['Nombre'] || row['nombre'] || row['Repuesto'] || '';
      const descripcion = row['Descripción'] || row['descripcion'] || '';
      const categoria = row['Categoría'] || row['categoria'] || '';
      const modeloStr = row['Modelo'] || row['modelo'] || row['Modelos'] || '';
      const stockRaw = row['Stock'] || row['stock'] || '0';
      const stockMinRaw = row['Stock mínimo'] || row['stock_minimo'] || '0';
      const estante = row['Estante'] || row['estante'] || '';
      const seccion = row['Sección'] || row['seccion'] || '';
      const observaciones = row['Observaciones'] || row['observaciones'] || '';

      const cleanCode = codigo_parte.toString().trim().toUpperCase();
      const cleanName = nombre.toString().trim();
      const cleanEstante = estante.toString().trim();
      const cleanSeccion = seccion.toString().trim();

      // Validar campos obligatorios
      if (!cleanCode) errors.push('Código de parte es obligatorio.');
      if (!cleanName) errors.push('Nombre es obligatorio.');
      if (!cleanEstante) errors.push('Estante es obligatorio.');
      if (!cleanSeccion) errors.push('Sección es obligatorio.');

      // Validar duplicados en el Excel y base de datos
      if (cleanCode) {
        if (fileCodesSet.has(cleanCode)) {
          errors.push(`Código duplicado en el mismo archivo Excel: "${cleanCode}".`);
        } else {
          fileCodesSet.add(cleanCode);
        }

        if (existingCodesSet.has(cleanCode)) {
          errors.push(`El código de parte "${cleanCode}" ya existe en la base de datos.`);
        }
      }

      // Validar Estante
      let estanteId = null;
      if (cleanEstante) {
        estanteId = estantesMap.get(cleanEstante.toLowerCase());
        if (!estanteId) {
          errors.push(`El estante "${cleanEstante}" no existe en el sistema.`);
        }
      }

      // Validar Sección
      let seccionId = null;
      if (cleanSeccion && estanteId) {
        seccionId = seccionesMap.get(`${estanteId}-${cleanSeccion.toLowerCase()}`);
        if (!seccionId) {
          errors.push(`La sección "${cleanSeccion}" no existe dentro del estante "${cleanEstante}".`);
        }
      }

      // Validar Categoria
      let categoriaId = null;
      if (categoria) {
        categoriaId = categoriasMap.get(categoria.toString().toLowerCase().trim());
        if (!categoriaId) {
          errors.push(`La categoría "${categoria}" no existe en el sistema.`);
        }
      }

      // Validar Stock
      const stock = parseInt(stockRaw);
      if (isNaN(stock) || stock < 0) {
        errors.push(`Stock debe ser un número entero mayor o igual a 0. Recibido: ${stockRaw}.`);
      }

      const stockMin = parseInt(stockMinRaw);
      if (isNaN(stockMin) || stockMin < 0) {
        errors.push(`Stock mínimo debe ser un número entero mayor o igual a 0. Recibido: ${stockMinRaw}.`);
      }

      // Mapear compatibilidad de modelos (pueden ser separados por comas)
      const compatibleModelsList = [];
      if (modeloStr) {
        const parts = modeloStr.toString().split(/[,;]/);
        for (const p of parts) {
          const cleanModelName = p.trim();
          if (cleanModelName) {
            const mId = modelosMap.get(cleanModelName.toLowerCase());
            if (mId) {
              compatibleModelsList.push(mId);
            } else {
              errors.push(`El modelo de equipo "${cleanModelName}" no existe en el catálogo.`);
            }
          }
        }
      }

      const isValid = errors.length === 0;
      if (isValid) validCount++;
      else errorCount++;

      listRegistros.push({
        fila: i + 2, // Fila en excel considerando cabecera
        codigo_parte: cleanCode,
        nombre: cleanName,
        descripcion,
        categoria: categoria || 'Sin categoría',
        categoria_id: categoriaId,
        modelos: modeloStr || 'Ninguno',
        modelos_ids: compatibleModelsList,
        stock: isNaN(stock) ? 0 : stock,
        stock_minimo: isNaN(stockMin) ? 0 : stockMin,
        estante: cleanEstante,
        estante_id: estanteId,
        seccion: cleanSeccion,
        seccion_id: seccionId,
        observaciones,
        errores: errors,
        valido: isValid
      });
    }

    // Si confirmamos y no hay errores insalvables (o el usuario decide continuar con lo válido)
    // Para ser estrictos y seguros, sólo permitimos guardar si todo está al 100% libre de errores
    if (shouldConfirm) {
      if (errorCount > 0) {
        return res.status(400).json({
          message: 'No se puede confirmar la importación. Corrige los registros con errores primero.',
          detalles: listRegistros
        });
      }

      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');

        for (const reg of listRegistros) {
          // Obtener o crear ubicación
          const ubicacion_id = await getOrCreateUbicacion(reg.estante_id, reg.seccion_id, client);

          // Estado
          let estado = 'Disponible';
          if (reg.stock === 0) estado = 'Sin stock';
          else if (reg.stock <= reg.stock_minimo) estado = 'Stock bajo';

          const insertRep = `
            INSERT INTO repuestos (
              codigo_parte, nombre, descripcion, categoria_id, fabricante, 
              stock, stock_minimo, estado, ubicacion_id, observaciones
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id
          `;
          const resIns = await client.query(insertRep, [
            reg.codigo_parte, reg.nombre, reg.descripcion, reg.categoria_id, 
            'Canon', // Por defecto o mapear si es necesario
            reg.stock, reg.stock_minimo, estado, ubicacion_id, reg.observaciones
          ]);
          const repId = resIns.rows[0].id;

          // Asignar modelos
          for (const modelId of reg.modelos_ids) {
            await client.query('INSERT INTO repuesto_modelo (repuesto_id, modelo_id) VALUES ($1, $2)', [repId, modelId]);
          }

          // Registrar movimiento inicial de Entrada
          await client.query(`
            INSERT INTO movimientos_stock (repuesto_id, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id)
            VALUES ($1, 'Entrada', $2, 0, $2, 'Carga masiva desde archivo Excel', $3)
          `, [repId, reg.stock, req.user.id]);
        }

        await client.query('COMMIT');
        return res.json({
          message: `Importación exitosa. Se insertaron ${validCount} repuestos correctamente.`,
          totalImportados: validCount
        });
      } catch (dbErr) {
        await client.query('ROLLBACK');
        console.error('Error de base de datos durante la importación masiva:', dbErr);
        return res.status(500).json({ message: 'Error interno de base de datos al importar registros.' });
      } finally {
        client.release();
      }
    }

    // De lo contrario, retornamos la vista previa para validación
    res.json({
      resumen: {
        encontrados: rawData.length,
        validos: validCount,
        errores: errorCount
      },
      registros: listRegistros
    });

  } catch (err) {
    console.error('Error en proceso de importación:', err);
    res.status(500).json({ message: 'Error al procesar el archivo Excel.' });
  }
});

module.exports = router;
