-- Script de inicialización de la base de datos de Repuestos - Depósito Datasystems

-- Habilitar extensión pgcrypto para encriptar contraseñas si fuera necesario, o uuid-ossp
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Eliminar tablas si existen (en orden inverso de dependencia)
DROP TABLE IF EXISTS movimientos_stock;
DROP TABLE IF EXISTS repuesto_modelo;
DROP TABLE IF EXISTS repuestos;
DROP TABLE IF EXISTS modelos;
DROP TABLE IF EXISTS ubicaciones;
DROP TABLE IF EXISTS secciones;
DROP TABLE IF EXISTS estantes;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS usuarios;

-- Tabla de Usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    usuario VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    clave VARCHAR(255) NOT NULL, -- Guardará hash bcrypt
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('Administrador', 'Técnico', 'Consulta')),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Categorías
CREATE TABLE categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Estantes
CREATE TABLE estantes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL, -- Ej: 'Estante 1'
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Secciones por Estante
CREATE TABLE secciones (
    id SERIAL PRIMARY KEY,
    estante_id INT NOT NULL REFERENCES estantes(id) ON DELETE CASCADE,
    nombre VARCHAR(50) NOT NULL, -- Ej: 'A', 'B', 'C'
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_estante_seccion UNIQUE (estante_id, nombre)
);

-- Tabla de Ubicaciones Físicas (Relaciona Estante y Sección)
CREATE TABLE ubicaciones (
    id SERIAL PRIMARY KEY,
    estante_id INT NOT NULL REFERENCES estantes(id) ON DELETE CASCADE,
    seccion_id INT NOT NULL REFERENCES secciones(id) ON DELETE CASCADE,
    codigo_ubicacion VARCHAR(50) UNIQUE NOT NULL, -- Ej: 'E1-A'
    descripcion TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_estante_seccion_ubicacion UNIQUE (estante_id, seccion_id)
);

-- Tabla de Modelos de Equipos
CREATE TABLE modelos (
    id SERIAL PRIMARY KEY,
    modelo VARCHAR(100) UNIQUE NOT NULL, -- Ej: 'iR 1643', 'iR ADV C5535i'
    fabricante VARCHAR(100) NOT NULL, -- Ej: 'Canon', 'HP'
    descripcion TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Repuestos
CREATE TABLE repuestos (
    id SERIAL PRIMARY KEY,
    codigo_parte VARCHAR(100) UNIQUE NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    categoria_id INT REFERENCES categorias(id) ON DELETE SET NULL,
    fabricante VARCHAR(100),
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    stock_minimo INT NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
    estado VARCHAR(30) NOT NULL DEFAULT 'Disponible' CHECK (estado IN ('Disponible', 'Stock bajo', 'Sin stock', 'En reparación', 'Obsoleto')),
    ubicacion_id INT REFERENCES ubicaciones(id) ON DELETE SET NULL,
    observaciones TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabla intermedia Repuesto-Modelo (Compatibilidad de repuestos con múltiples modelos)
CREATE TABLE repuesto_modelo (
    repuesto_id INT NOT NULL REFERENCES repuestos(id) ON DELETE CASCADE,
    modelo_id INT NOT NULL REFERENCES modelos(id) ON DELETE CASCADE,
    PRIMARY KEY (repuesto_id, modelo_id)
);

-- Tabla de Historial de Movimientos de Stock
CREATE TABLE movimientos_stock (
    id SERIAL PRIMARY KEY,
    repuesto_id INT NOT NULL REFERENCES repuestos(id) ON DELETE CASCADE,
    tipo_movimiento VARCHAR(20) NOT NULL CHECK (tipo_movimiento IN ('Entrada', 'Salida', 'Ajuste', 'Transferencia')),
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL,
    stock_nuevo INT NOT NULL,
    motivo VARCHAR(255),
    usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Creación de Índices para optimizar las búsquedas
CREATE INDEX idx_repuestos_codigo_parte ON repuestos(codigo_parte);
CREATE INDEX idx_repuestos_nombre ON repuestos(nombre);
CREATE INDEX idx_repuestos_categoria ON repuestos(categoria_id);
CREATE INDEX idx_repuestos_ubicacion ON repuestos(ubicacion_id);
CREATE INDEX idx_secciones_estante ON secciones(estante_id);
CREATE INDEX idx_ubicaciones_estante_seccion ON ubicaciones(estante_id, seccion_id);
CREATE INDEX idx_repuesto_modelo_repuesto ON repuesto_modelo(repuesto_id);
CREATE INDEX idx_repuesto_modelo_modelo ON repuesto_modelo(modelo_id);
CREATE INDEX idx_movimientos_repuesto ON movimientos_stock(repuesto_id);

-- Función para actualizar la columna updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers de updated_at para repuestos, categorias, estantes, secciones, modelos
CREATE TRIGGER update_repuestos_updated_at BEFORE UPDATE ON repuestos FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_categorias_updated_at BEFORE UPDATE ON categorias FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_estantes_updated_at BEFORE UPDATE ON estantes FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_secciones_updated_at BEFORE UPDATE ON secciones FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_modelos_updated_at BEFORE UPDATE ON modelos FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
