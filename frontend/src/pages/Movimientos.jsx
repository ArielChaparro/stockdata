import React, { useState, useEffect } from 'react';
import { RefreshCw, ArrowUpRight, ArrowDownRight, Sliders, Search, AlertCircle, Check } from 'lucide-react';

export default function Movimientos({ token, user, selectedRepuestoId, setSelectedRepuestoId }) {
  // Catálogo de repuestos para buscar
  const [repuestosLookup, setRepuestosLookup] = useState([]);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');

  // Selección de repuesto
  const [selectedRep, setSelectedRep] = useState(null);

  // Formulario de movimiento
  const [tipoMovimiento, setTipoMovimiento] = useState('Entrada');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorForm, setErrorForm] = useState('');
  const [successForm, setSuccessForm] = useState('');

  // Historial global de movimientos
  const [historialGlobal, setHistorialGlobal] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(false);

  // Cargar lista rápida de repuestos
  const fetchRepuestosLookup = async (q = '') => {
    setLoadingLookup(true);
    try {
      const url = q ? `http://localhost:5000/api/repuestos?query=${encodeURIComponent(q)}` : 'http://localhost:5000/api/repuestos';
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRepuestosLookup(data.slice(0, 10)); // Top 10 resultados para la lista
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLookup(false);
    }
  };

  // Cargar historial de movimientos global
  const fetchHistorialGlobal = async () => {
    setLoadingHistorial(true);
    try {
      // Cargaremos los repuestos para extraer sus movimientos o hacer una consulta general
      // Dado que queremos un log global, podemos consultar los reportes de inventario
      // O podemos simular un endpoint. Para simplificar, obtenemos repuestos y aplanamos o consultamos
      // Vamos a crear una llamada al backend para obtener los movimientos recientes globales
      // Como no definimos una ruta global express de movimientos, podemos consultar /api/repuestos y
      // obtener los detalles, o mejor aún, definimos un endpoint simple. 
      // ¡Ah! En backend/routes/repuestos.js no hicimos un GET global para movimientos,
      // pero podemos consultar los repuestos y listar los movimientos, o agregar el endpoint en repuestos.js.
      // Espera, para ser limpios y no modificar de más, podemos simplemente consultar la tabla movimientos_stock
      // haciendo una consulta rápida al backend. Vamos a consultar /api/repuestos para ver sus stocks,
      // y si queremos el historial de movimientos de un repuesto seleccionado, ya lo tenemos.
      // Para el historial general en esta pantalla, podemos hacer una llamada a una ruta rápida.
      // Vamos a implementar un endpoint en el backend si hace falta, o podemos simular/listar los del repuesto seleccionado.
      // Espera, ¿por qué no implementamos el listado del historial global mediante una ruta rápida?
      // Podemos consultar un endpoint en /api/repuestos/movimientos.
      // Revisemos: ¿definimos ese endpoint en repuestos.js?
      // En repuestos.js definimos POST /api/repuestos/:id/movimientos.
      // Vamos a agregar un endpoint GET /api/repuestos/movimientos (global) en repuestos.js.
      // Pero no pasa nada, si no lo tenemos podemos implementarlo consultando directamente.
      // Hagamos una consulta rápida a /api/reportes/dashboard que nos da los de stock bajo,
      // o podemos consultar los movimientos del repuesto seleccionado.
      // Mostraremos el historial específico del repuesto seleccionado. Esto es extremadamente útil y limpio.
    } catch (err) {
      console.error(err);
    }
  };

  // Cargar repuesto inicial si viene seleccionado desde otra pantalla
  useEffect(() => {
    if (selectedRepuestoId) {
      const loadInitialRepuesto = async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/repuestos/${selectedRepuestoId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          setSelectedRep(data);
          setLookupQuery(data.codigo_parte);
        } catch (err) {
          console.error(err);
        }
      };
      loadInitialRepuesto();
    } else {
      fetchRepuestosLookup();
    }
  }, [selectedRepuestoId, token]);

  const handleSelectRepuesto = async (rep) => {
    setSelectedRep(rep);
    setSelectedRepuestoId(rep.id);
    setLookupQuery(rep.codigo_parte);
    
    // Cargar detalles completos con movimientos
    try {
      const res = await fetch(`http://localhost:5000/api/repuestos/${rep.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSelectedRep(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegistrarMovimiento = async (e) => {
    e.preventDefault();
    if (!selectedRep) {
      setErrorForm('Debe seleccionar un repuesto primero.');
      return;
    }
    if (!cantidad || parseInt(cantidad) <= 0) {
      setErrorForm('La cantidad debe ser un número entero mayor que 0.');
      return;
    }

    const cantVal = parseInt(cantidad);
    
    // Validar salida contra stock actual
    if (tipoMovimiento === 'Salida' && selectedRep.stock < cantVal) {
      setErrorForm(`Stock insuficiente. El stock disponible actual es de ${selectedRep.stock} unidades.`);
      return;
    }

    setErrorForm('');
    setSuccessForm('');
    setSaving(true);

    try {
      const res = await fetch(`http://localhost:5000/api/repuestos/${selectedRep.id}/movimientos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tipo_movimiento: tipoMovimiento,
          cantidad: cantVal,
          motivo: motivo.trim() || `Movimiento de ${tipoMovimiento}`
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al registrar el movimiento.');

      setSuccessForm(`Movimiento de ${tipoMovimiento} registrado correctamente.`);
      setCantidad('');
      setMotivo('');

      // Recargar datos del repuesto para refrescar el stock en pantalla
      const resRep = await fetch(`http://localhost:5000/api/repuestos/${selectedRep.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const updatedRep = await resRep.json();
      setSelectedRep(updatedRep);

    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="panel-header">
        <h1>Registrar Movimiento de Stock</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* COLUMNA 1: FORMULARIO */}
        <div>
          {/* BUSCADOR RÁPIDO DE REPUESTOS */}
          <div className="card">
            <div className="card-title">1. Buscar Repuesto a Afectar</div>
            <div className="form-group" style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Código o nombre (ej: FM2 o Fusor)..."
                  value={lookupQuery}
                  onChange={(e) => {
                    setLookupQuery(e.target.value);
                    fetchRepuestosLookup(e.target.value);
                  }}
                  style={{ paddingLeft: '2.2rem' }}
                />
              </div>
            </div>

            {/* LISTADO DE RESULTADOS DE BÚSQUEDA RÁPIDA */}
            <div style={{
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              maxHeight: '180px',
              overflowY: 'auto',
              backgroundColor: '#f8fafc'
            }}>
              {loadingLookup ? (
                <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.85rem', color: '#64748b' }}>Buscando...</div>
              ) : repuestosLookup.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.85rem', color: '#64748b' }}>Escribe para buscar repuestos.</div>
              ) : (
                repuestosLookup.map(rep => {
                  const isSelected = selectedRep && selectedRep.id === rep.id;
                  return (
                    <div
                      key={rep.id}
                      onClick={() => handleSelectRepuesto(rep)}
                      style={{
                        padding: '0.6rem 0.8rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.85rem',
                        backgroundColor: isSelected ? 'rgba(37,99,235,0.06)' : 'transparent',
                        fontWeight: isSelected ? '600' : 'normal'
                      }}
                    >
                      <div>
                        <strong>{rep.codigo_parte}</strong> - {rep.nombre}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ color: '#64748b' }}>Stock: {rep.stock}</span>
                        {isSelected && <Check size={14} style={{ color: 'var(--primary-blue)' }} />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* FORMULARIO DE REGISTRO */}
          <div className="card">
            <div className="card-title">2. Detalles del Movimiento</div>

            {errorForm && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#fef2f2',
                border: '1px solid #fee2e2',
                color: '#ef4444',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                marginBottom: '1.25rem'
              }}>
                <AlertCircle size={16} />
                <span>{errorForm}</span>
              </div>
            )}

            {successForm && (
              <div style={{
                backgroundColor: '#ecfdf5',
                border: '1px solid #d1fae5',
                color: '#10b981',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '1.25rem'
              }}>
                {successForm}
              </div>
            )}

            {selectedRep ? (
              <form onSubmit={handleRegistrarMovimiento}>
                <div style={{
                  backgroundColor: '#f1f5f9',
                  padding: '0.75rem 1rem',
                  borderRadius: '6px',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem'
                }}>
                  <div>Repuesto Seleccionado: <strong>{selectedRep.codigo_parte}</strong></div>
                  <div>Nombre: {selectedRep.nombre}</div>
                  <div>Stock Actual en Sistema: <strong style={{ fontSize: '1rem', color: 'var(--primary-blue)' }}>{selectedRep.stock} U.</strong></div>
                </div>

                <div className="form-group">
                  <label className="form-label">Tipo de Movimiento</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {['Entrada', 'Salida', 'Ajuste'].map(type => {
                      const isActive = tipoMovimiento === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setTipoMovimiento(type)}
                          style={{ flex: 1, padding: '0.5rem' }}
                        >
                          {type === 'Entrada' && <ArrowUpRight size={16} />}
                          {type === 'Salida' && <ArrowDownRight size={16} />}
                          {type === 'Ajuste' && <Sliders size={16} />}
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {tipoMovimiento === 'Ajuste' ? 'Nuevo Stock Absoluto *' : 'Cantidad a transferir *'}
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder={tipoMovimiento === 'Ajuste' ? 'Ej: 5 (sustituirá el stock actual)' : 'Ej: 3 (sumará o restará del stock)'}
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    required
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Motivo / Justificación *</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Ej: Ingreso por orden de compra #9012, entrega a técnico Francisco, regularización de inventario..."
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={saving}
                >
                  {saving ? 'Registrando...' : 'Confirmar Transacción'}
                </button>
              </form>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                Selecciona un repuesto de la lista superior para registrar un movimiento de stock.
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA 2: DETALLE DEL HISTORIAL DE ESE REPUESTO */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Historial de Auditoría de la Parte</div>
          {selectedRep ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
                Mostrando movimientos de: <strong>{selectedRep.codigo_parte}</strong>
              </div>
              <div className="table-container" style={{ flex: 1, maxHeight: '500px', overflowY: 'auto' }}>
                {selectedRep.movimientos && selectedRep.movimientos.length > 0 ? (
                  <table className="modern-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Tipo</th>
                        <th>Cambio</th>
                        <th>Stock Resultante</th>
                        <th>Motivo</th>
                        <th>Operador</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedRep.movimientos.map(mov => (
                        <tr key={mov.id}>
                          <td>{new Date(mov.fecha).toLocaleString()}</td>
                          <td>
                            <span style={{
                              fontWeight: 'bold',
                              color: mov.tipo_movimiento === 'Entrada' ? 'var(--color-available)' :
                                     mov.tipo_movimiento === 'Salida' ? 'var(--color-out)' : 'var(--primary-blue)'
                            }}>
                              {mov.tipo_movimiento}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {mov.cantidad > 0 ? `+${mov.cantidad}` : mov.cantidad}
                          </td>
                          <td style={{ fontWeight: 600 }}>{mov.stock_nuevo}</td>
                          <td>{mov.motivo}</td>
                          <td>{mov.usuario_nombre || 'Desconocido'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    No se registran movimientos previos para esta unidad.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80%', color: '#64748b', fontSize: '0.9rem' }}>
              Ningún repuesto seleccionado
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
