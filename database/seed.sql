-- Script de datos de prueba para Repuestos - Depósito Datasystems

-- Limpiar datos existentes
TRUNCATE TABLE movimientos_stock RESTART IDENTITY CASCADE;
TRUNCATE TABLE repuesto_modelo RESTART IDENTITY CASCADE;
TRUNCATE TABLE repuestos RESTART IDENTITY CASCADE;
TRUNCATE TABLE modelos RESTART IDENTITY CASCADE;
TRUNCATE TABLE ubicaciones RESTART IDENTITY CASCADE;
TRUNCATE TABLE secciones RESTART IDENTITY CASCADE;
TRUNCATE TABLE estantes RESTART IDENTITY CASCADE;
TRUNCATE TABLE categorias RESTART IDENTITY CASCADE;
TRUNCATE TABLE usuarios RESTART IDENTITY CASCADE;

-- Insertar Usuarios con sus claves encriptadas (password: admin123 para admin, tecnico123 para tecnico, consulta123 para consulta)
-- Hashes generados con bcrypt (10 rounds)
INSERT INTO usuarios (usuario, nombre, clave, rol, activo) VALUES
('admin', 'Administrador Datasystems', '$2a$10$X7sGa22piDqEHXdKzU59WuosHeNPF73dzk8tvzLRKQ1oS9DOTp5QK', 'Administrador', true),
('tecnico', 'Técnico Taller', '$2a$10$WovM700om0zRdTjOF4VGUeQVysVbuwjtxE/hkKkoTf.VmG8/QCcti', 'Técnico', true),
('consulta', 'Consulta Depósito', '$2a$10$M3KeJT.fdPsZCOpKrjtch.BSFDhbcpOMhs/sd1mPpBkzXKYwufkFW', 'Consulta', true);

-- Insertar Categorías
INSERT INTO categorias (nombre, descripcion, activo) VALUES
('Fusores', 'Unidades fusoras completas y partes de fusor', true),
('ITB', 'Bandas de transferencia intermedia (Intermediate Transfer Belt)', true),
('Rodillos', 'Rodillos de presión, de calor, de registro y pickup', true),
('ADF', 'Repuestos para el alimentador automático de documentos', true),
('Placas', 'Placas lógicas, fuentes de poder, sensores principales', true),
('Motores', 'Motores principales, motores de elevación y ventiladores', true),
('Engranajes', 'Engranajes individuales y kits de engranajes de tracción', true),
('Sensores', 'Sensores de paso, de tapa y ópticos', true),
('Cables', 'Cables planos, arneses de cables y conectores', true),
('Conectores', 'Conectores de corriente y de datos', true),
('Carcasas', 'Tapas, soportes plásticos y bandejas externas', true),
('Bandejas', 'Cassettes de papel y guías de papel', true),
('Kits de mantenimiento', 'Kits de mantenimiento periódico con rodillos y filtros', true),
('Otros', 'Otros repuestos menores no categorizados', true);

-- Insertar Estantes
INSERT INTO estantes (nombre, descripcion, activo) VALUES
('Estante 1', 'Estante principal del depósito A', true),
('Estante 2', 'Estante secundario para partes medianas', true),
('Estante 3', 'Estante para repuestos pequeños y sensores', true),
('Estante 4', 'Estante de partes de desarme', true);

-- Insertar Secciones para cada Estante
-- Estante 1
INSERT INTO secciones (estante_id, nombre, descripcion, activo) VALUES
(1, 'A', 'Fila superior izquierda', true),
(1, 'B', 'Fila superior derecha', true),
(1, 'C', 'Fila inferior izquierda', true),
(1, 'D', 'Fila inferior derecha', true);

-- Estante 2
INSERT INTO secciones (estante_id, nombre, descripcion, activo) VALUES
(2, 'A', 'Nivel 1 de carga', true),
(2, 'B', 'Nivel 2 de carga', true),
(2, 'C', 'Nivel 3 de carga', true),
(2, 'D', 'Nivel 4 de carga', true);

-- Estante 3
INSERT INTO secciones (estante_id, nombre, descripcion, activo) VALUES
(3, 'A', 'Gavetero plástico rojo', true),
(3, 'B', 'Gavetero plástico azul', true),
(3, 'C', 'Cajas organizadoras', true);

-- Estante 4
INSERT INTO secciones (estante_id, nombre, descripcion, activo) VALUES
(4, 'A', 'Sección A desarme general', true),
(4, 'B', 'Sección B desarme general', true);

-- Insertar Ubicaciones (Relacionando estantes y secciones)
-- Estante 1
INSERT INTO ubicaciones (estante_id, seccion_id, codigo_ubicacion, descripcion) VALUES
(1, 1, 'E1-A', 'Estante 1 - Sección A'),
(1, 2, 'E1-B', 'Estante 1 - Sección B'),
(1, 3, 'E1-C', 'Estante 1 - Sección C'),
(1, 4, 'E1-D', 'Estante 1 - Sección D');

-- Estante 2
INSERT INTO ubicaciones (estante_id, seccion_id, codigo_ubicacion, descripcion) VALUES
(2, 5, 'E2-A', 'Estante 2 - Sección A'),
(2, 6, 'E2-B', 'Estante 2 - Sección B'),
(2, 7, 'E2-C', 'Estante 2 - Sección C'),
(2, 8, 'E2-D', 'Estante 2 - Sección D');

-- Estante 3
INSERT INTO ubicaciones (estante_id, seccion_id, codigo_ubicacion, descripcion) VALUES
(3, 9, 'E3-A', 'Estante 3 - Sección A'),
(3, 10, 'E3-B', 'Estante 3 - Sección B'),
(3, 11, 'E3-C', 'Estante 3 - Sección C');

-- Estante 4
INSERT INTO ubicaciones (estante_id, seccion_id, codigo_ubicacion, descripcion) VALUES
(4, 12, 'E4-A', 'Estante 4 - Sección A'),
(4, 13, 'E4-B', 'Estante 4 - Sección B');

-- Insertar Modelos de Equipos
INSERT INTO modelos (modelo, fabricante, descripcion) VALUES
('iR 1643', 'Canon', 'Multifuncional Monocromo A4'),
('iR 1643i', 'Canon', 'Multifuncional Monocromo A4 con red'),
('iR 1643iF', 'Canon', 'Multifuncional Monocromo A4 con Fax'),
('iR ADV C5535i', 'Canon', 'Color Multifuncional A3 Corporativo'),
('C3226i', 'Canon', 'Color Multifuncional A3 Oficina'),
('M404dn', 'HP', 'Impresora Monocromática A4 Laser Jet'),
('M507dn', 'HP', 'Impresora Monocromática de Alta Producción');

-- Insertar Repuestos de Ejemplo
INSERT INTO repuestos (codigo_parte, nombre, descripcion, categoria_id, fabricante, stock, stock_minimo, estado, ubicacion_id, observaciones) VALUES
('FM2-HHHE-000', 'Fusor', 'Unidad fusora completa para equipo Canon iR1643', 1, 'Canon', 3, 2, 'Disponible', 1, 'Revisar rodillos al instalar. Muy frágil.'),
('FM2-AAAA-001', 'Rodillo de presión', 'Rodillo de presión de fusión inferior', 3, 'Canon', 8, 3, 'Disponible', 1, 'Repuesto alternativo OEM de alta duración.'),
('FM3-BBBB-002', 'ITB Unit', 'Banda de transferencia intermedia (ITB Assembly)', 2, 'Canon', 2, 2, 'Disponible', 2, 'Mantener en su caja sellada con protección contra la luz.'),
('FC5-CCCC-003', 'Placa principal', 'Placa lógica principal (Main Board)', 5, 'Canon', 1, 2, 'Stock bajo', 5, 'Viene programada de fábrica, revisar versión de firmware.'),
('FD4-DDDD-004', 'Cable CIS', 'Cable plano flexible para escaner CIS', 9, 'Canon', 12, 5, 'Disponible', 7, 'Revisar curvatura en el montaje para evitar cortes.'),
('FE6-EEEE-005', 'Sensor ADF', 'Sensor fotoeléctrico de detección de papel ADF', 8, 'Canon', 5, 2, 'Disponible', 9, 'Limpiar lentes con alcohol isopropílico.'),
('RM2-5679-000', 'Rodillo Pick-up Tray 1', 'Rodillo de alimentación/arrastre de papel de la bandeja 1', 3, 'HP', 0, 5, 'Sin stock', 6, 'Consumible crítico, se vende mucho.'),
('JC96-06292A', 'Unidad de Fusor M404', 'Unidad fusora completa 220V para HP LaserJet Pro M404', 1, 'HP', 2, 1, 'Disponible', 3, 'Garantía oficial de 3 meses.'),
('PL-LOG-M404', 'Placa Lógica HP M404', 'Placa de control principal lógica HP M404dn', 5, 'HP', 1, 1, 'Disponible', 10, 'Ajustar la dirección IP antes de entregar.');

-- Relacionar Repuestos con Modelos compatibles (repuesto_modelo)
-- Fusor FM2-HHHE-000 es compatible con iR 1643 (id=1), iR 1643i (id=2), iR 1643iF (id=3)
INSERT INTO repuesto_modelo (repuesto_id, modelo_id) VALUES
(1, 1), (1, 2), (1, 3),
-- Rodillo de presion FM2-AAAA-001 es compatible con iR 1643 (id=1), iR 1643i (id=2), iR 1643iF (id=3)
(2, 1), (2, 2), (2, 3),
-- ITB Unit FM3-BBBB-002 es compatible con iR ADV C5535i (id=4) y C3226i (id=5)
(3, 4), (3, 5),
-- Placa principal FC5-CCCC-003 compatible con iR 1643 (id=1)
(4, 1),
-- Cable CIS FD4-DDDD-004 compatible con iR ADV C5535i (id=4)
(5, 4),
-- Sensor ADF FE6-EEEE-005 compatible con iR 1643 (id=1) e iR ADV C5535i (id=4)
(6, 1), (6, 4),
-- Rodillo Pick-up RM2-5679-000 compatible con HP M404dn (id=6)
(7, 6),
-- Unidad de Fusor HP M404 compatible con HP M404dn (id=6)
(8, 6),
-- Placa Lógica HP M404 compatible con HP M404dn (id=6)
(9, 6);

-- Insertar Movimientos de Stock Iniciales
-- Fusor (id=1): Entrada inicial de 5 unidades, luego salida de 2
INSERT INTO movimientos_stock (repuesto_id, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id) VALUES
(1, 'Entrada', 5, 0, 5, 'Ingreso por compra - Factura #9817', 1),
(1, 'Salida', 2, 5, 3, 'Reparación de equipo en taller - Orden #4312', 2),
-- Rodillo de presion (id=2): Entrada inicial de 8 unidades
(2, 'Entrada', 8, 0, 8, 'Ingreso inicial por inventariado físico', 1),
-- ITB (id=3): Entrada inicial de 2 unidades
(3, 'Entrada', 2, 0, 2, 'Ingreso inicial por inventariado físico', 1),
-- Placa principal (id=4): Entrada inicial de 1 unidad
(4, 'Entrada', 1, 0, 1, 'Ingreso de repuesto recuperado de desguace', 2),
-- Cable CIS (id=5): Entrada inicial de 12 unidades
(5, 'Entrada', 12, 0, 12, 'Compra de lote a proveedor local', 1),
-- Sensor ADF (id=6): Entrada inicial de 5 unidades
(6, 'Entrada', 5, 0, 5, 'Ingreso inicial por inventariado físico', 1),
-- Rodillo HP (id=7): Sin stock inicial, no tiene movimientos aún o tuvo salidas completas
(7, 'Entrada', 3, 0, 3, 'Ingreso por compra', 1),
(7, 'Salida', 3, 3, 0, 'Despachado a cliente final - Factura #0192', 2),
-- Unidad Fusor HP (id=8): Entrada inicial de 2 unidades
(8, 'Entrada', 2, 0, 2, 'Ingreso inicial por inventariado físico', 1),
-- Placa Logica HP M404 (id=9): Entrada de 1 unidad
(9, 'Entrada', 1, 0, 1, 'Compra especial para cliente corporativo', 1);
