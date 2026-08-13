import React, { useState, useEffect } from 'react';
import { Save, ArrowLeft, Loader2, Info } from 'lucide-react';

export default function RegistrarEditarRepuesto({ token, user, selectedRepuestoId, setSelectedRepuestoId, setPage }) {
  const isEdit = !!selectedRepuestoId;

  // Form states
  const [codigoParte, setCodigoParte] = useState('');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [fabricante, setFabricante] = useState('Canon');
  const [stock, setStock] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('2');
  const [estanteId, setEstanteId] = useState('');
  const [seccionId, setSeccionId] = useState('');
  const [estado, setEstado] = useState('Disponible');
  const [observaciones, setObservaciones] = useState('');
  const [modelosCompatibles, setModelosCompatibles] = useState([]); // Array de ids de modelos seleccionados

  // Catálogos
  const [categorias, setCategorias] = useState([]);
  const [estantes, setEstantes] = useState([]);
  const [secciones, setSecciones] = useState([]);
  const [filteredSecciones, setFilteredSecciones] = useState([]);
  const [modelos, setModelos] = useState([]);

  // States de carga
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Cargar catálogos
  useEffect(() => {
    const fetchCatalogs = async () => {
      setLoading(true);
      try {
        const headers = { 'Authorization': `Bearer ${token}` };
        const [resCat, resEst, resSec, resMod] = await Promise.all([
          fetch('http://localhost:5000/api/categorias', { headers }),
          fetch('http://localhost:5000/api/ubicaciones/estantes', { headers }),
          fetch('http://localhost:5000/api/ubicaciones/secciones', { headers }),
          fetch('http://localhost:5000/api/modelos', { headers })
        ]);

        const [cats, ests, secs, mods] = await Promise.all([
          resCat.json(),
          resEst.json(),
          resSec.json(),
          resMod.json()
        ]);

        setCategorias(cats);
        setEstantes(ests);
        setSecciones(secs);
        setModelos(mods);

        // Si es modo edición, cargar los datos del repuesto actual
        if (isEdit) {
          const resRep = await fetch(`http://localhost:5000/api/repuestos/${selectedRepuestoId}`, { headers });
          if (!resRep.ok) throw new Error('No se pudo cargar el detalle del repuesto a editar.');
          const rep = await resRep.json();

          setCodigoParte(rep.codigo_parte);
          setNombre(rep.nombre);
          setDescripcion(rep.descripcion || '');
          setCategoriaId(rep.categoria_id || '');
          setFabricante(rep.fabricante || '');
          setStock(rep.stock.toString());
          setStockMinimo(rep.stock_minimo.toString());
          setEstanteId(rep.estante_id || '');
          setSeccionId(rep.seccion_id || '');
          setEstado(rep.estado);
          setObservaciones(rep.observaciones || '');
          if (rep.modelos) {
            setModelosCompatibles(rep.modelos.map(m => m.id));
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCatalogs();
  }, [token, selectedRepuestoId, isEdit]);

  // Filtrar secciones cuando cambia el estante seleccionado
  useEffect(() => {
    if (estanteId) {
      setFilteredSecciones(secciones.filter(s => s.estante_id === parseInt(estanteId)));
    } else {
      setFilteredSecciones([]);
    }
  }, [estanteId, secciones]);

  // Manejar checkboxes de modelos compatibles
  const handleModeloCheckboxChange = (id) => {
    if (modelosCompatibles.includes(id)) {
      setModelosCompatibles(modelosCompatibles.filter(mId => mId !== id));
    } else {
      setModelosCompatibles([...modelosCompatibles, id]);
    }
  };

  // Guardar datos
  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!codigoParte.trim() || !nombre.trim() || !estanteId || !seccionId || stock === '') {
      setError('Por favor, completa todos los campos obligatorios (*).');
      return;
    }

    setError('');
    setSuccess('');
    setSaving(true);

    const payload = {
      codigo_parte: codigoParte,
      nombre,
      descripcion,
      categoria_id: categoriaId ? parseInt(categoriaId) : null,
      fabricante,
      stock_minimo: parseInt(stockMinimo),
      estante_id: parseInt(estanteId),
      seccion_id: parseInt(seccionId),
      estado,
      observaciones,
      modelos_ids: modelosCompatibles
    };

    // Si es creación, incluir stock inicial
    if (!isEdit) {
      payload.stock = parseInt(stock);
    }

    try {
      const url = isEdit
        ? `http://localhost:5000/api/repuestos/${selectedRepuestoId}`
        : 'http://localhost:5000/api/repuestos';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar el repuesto.');

      setSuccess(isEdit ? 'Repuesto actualizado correctamente.' : 'Repuesto registrado exitosamente.');
      
      // Esperar 1.5s y volver
      setTimeout(() => {
        if (isEdit) {
          setPage('buscar');
        } else {
          // Limpiar formulario si es nuevo registro
          setCodigoParte('');
          setNombre('');
          setDescripcion('');
          setCategoriaId('');
          setStock('0');
          setStockMinimo('2');
          setEstanteId('');
          setSeccionId('');
          setEstado('Disponible');
          setObservaciones('');
          setModelosCompatibles([]);
          setSuccess('');
        }
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleVolver = () => {
    setSelectedRepuestoId(null);
    setPage('buscar');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <Loader2 className="pulse-indicator" style={{ animation: 'spin 1s linear infinite', backgroundColor: 'transparent', boxShadow: 'none' }} size={40} />
        <span style={{ color: '#64748b' }}>Cargando catálogo...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="panel-header">
        <h1>{isEdit ? 'Editar Repuesto' : 'Registrar Nuevo Repuesto'}</h1>
        <button className="btn btn-secondary" onClick={handleVolver}>
          <ArrowLeft size={16} />
          Volver al buscador
        </button>
      </div>

      {error && (
        <div className="card" style={{ borderColor: '#fee2e2', backgroundColor: '#fef2f2', color: '#ef4444', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {success && (
        <div className="card" style={{ borderColor: '#d1fae5', backgroundColor: '#ecfdf5', color: '#10b981', marginBottom: '1.5rem', fontWeight: 600 }}>
          {success}
        </div>
      )}

      <div className="card">
        <form onSubmit={handleGuardar}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            
            {/* LADO IZQUIERDO: DATOS GENERALES */}
            <div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.1rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem', color: 'var(--primary-dark)' }}>
                Información Básica
              </h3>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Código de parte *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: FM2-HHHE-000"
                    value={codigoParte}
                    onChange={(e) => setCodigoParte(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Fabricante</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: Canon, HP"
                    value={fabricante}
                    onChange={(e) => setFabricante(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Nombre del repuesto *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej: Unidad Fusora iR 1643"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea
                  rows="3"
                  className="form-control"
                  placeholder="Escribe detalles técnicos del repuesto..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Categoría</label>
                  <select
                    className="form-control"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                  >
                    <option value="">Seleccione categoría</option>
                    {categorias.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estado Inicial</label>
                  <select
                    className="form-control"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Stock bajo">Stock bajo</option>
                    <option value="Sin stock">Sin stock</option>
                    <option value="En reparación">En reparación</option>
                    <option value="Obsoleto">Obsoleto</option>
                  </select>
                </div>
              </div>

              {/* GESTIÓN DE STOCK RESTINGIDA EN EDICIÓN */}
              <div className="form-row" style={{ marginTop: '0.5rem' }}>
                <div className="form-group">
                  <label className="form-label">Stock {isEdit ? '(Lectura)' : 'Inicial *'}</label>
                  <input
                    type="number"
                    className="form-control"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    disabled={isEdit}
                    required={!isEdit}
                    style={isEdit ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                  />
                  {isEdit && (
                    <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', gap: '0.25rem', marginTop: '0.25rem', alignItems: 'center' }}>
                      <Info size={12} /> Para cambiar stock usa la sección "Movimientos".
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Mínimo</label>
                  <input
                    type="number"
                    className="form-control"
                    value={stockMinimo}
                    onChange={(e) => setStockMinimo(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* LADO DERECHO: UBICACIÓN Y MODELOS COMPATIBLES */}
            <div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.1rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem', color: 'var(--primary-dark)' }}>
                Ubicación Física *
              </h3>

              <div className="form-row" style={{ marginBottom: '1.5rem' }}>
                <div className="form-group">
                  <label className="form-label">Estante *</label>
                  <select
                    className="form-control"
                    value={estanteId}
                    onChange={(e) => setEstanteId(e.target.value)}
                    required
                  >
                    <option value="">Selecciona Estante</option>
                    {estantes.map(e => (
                      <option key={e.id} value={e.id}>{e.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Sección *</label>
                  <select
                    className="form-control"
                    value={seccionId}
                    onChange={(e) => setSeccionId(e.target.value)}
                    disabled={!estanteId}
                    required
                  >
                    <option value="">{estanteId ? 'Selecciona Sección' : 'Elige estante primero'}</option>
                    {filteredSecciones.map(s => (
                      <option key={s.id} value={s.id}>{s.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.1rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem', color: 'var(--primary-dark)' }}>
                Compatibilidad con Modelos
              </h3>
              <div style={{
                maxHeight: '180px',
                overflowY: 'auto',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                padding: '0.75rem',
                backgroundColor: '#f8fafc',
                marginBottom: '1.5rem'
              }}>
                {modelos.length === 0 ? (
                  <span style={{ fontSize: '0.85rem', color: '#64748b' }}>No hay modelos cargados.</span>
                ) : (
                  modelos.map(m => (
                    <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <input
                        type="checkbox"
                        id={`model-${m.id}`}
                        checked={modelosCompatibles.includes(m.id)}
                        onChange={() => handleModeloCheckboxChange(m.id)}
                        style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      <label htmlFor={`model-${m.id}`} style={{ fontSize: '0.85rem', cursor: 'pointer', userSelect: 'none' }}>
                        <strong>{m.fabricante}</strong> {m.modelo}
                      </label>
                    </div>
                  ))
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Observaciones Adicionales</label>
                <textarea
                  rows="3"
                  className="form-control"
                  placeholder="Observaciones de almacenamiento o técnicos..."
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={handleVolver} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  Guardando...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {isEdit ? 'Actualizar Repuesto' : 'Registrar Repuesto'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
