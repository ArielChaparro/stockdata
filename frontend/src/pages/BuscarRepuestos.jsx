import React, { useState, useEffect } from 'react';
import { Search, RotateCcw, Eye, MapPin, Printer, Plus, AlertCircle, FileSpreadsheet, FileText, ChevronRight, FileDown } from 'lucide-react';
import ShelfVisual from '../components/ShelfVisual';

export default function BuscarRepuestos({ token, user, selectedRepuestoId, setSelectedRepuestoId, setPage }) {
  // Estados de Filtros
  const [query, setQuery] = useState('');
  const [codigoParte, setCodigoParte] = useState('');
  const [nombre, setNombre] = useState('');
  const [modeloId, setModeloId] = useState('');
  const [estanteId, setEstanteId] = useState('');
  const [seccionId, setSeccionId] = useState('');
  const [estado, setEstado] = useState('Todos');

  // Catálogos
  const [modelos, setModelos] = useState([]);
  const [estantes, setEstantes] = useState([]);
  const [secciones, setSecciones] = useState([]);
  const [filteredSecciones, setFilteredSecciones] = useState([]);

  // Resultados
  const [repuestos, setRepuestos] = useState([]);
  const [selectedRepuesto, setSelectedRepuesto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargar Catálogos iniciales
  useEffect(() => {
    const fetchCatalogs = async () => {
      try {
        const headers = { 'Authorization': `Bearer ${token}` };
        const [resMod, resEst, resSec] = await Promise.all([
          fetch('http://localhost:5000/api/modelos', { headers }),
          fetch('http://localhost:5000/api/ubicaciones/estantes', { headers }),
          fetch('http://localhost:5000/api/ubicaciones/secciones', { headers })
        ]);

        const [mods, ests, secs] = await Promise.all([
          resMod.json(),
          resEst.json(),
          resSec.json()
        ]);

        setModelos(mods);
        setEstantes(ests);
        setSecciones(secs);
      } catch (err) {
        console.error('Error al cargar catálogos:', err);
      }
    };
    fetchCatalogs();
  }, [token]);

  // Filtrar secciones cuando cambia el estante seleccionado
  useEffect(() => {
    if (estanteId) {
      setFilteredSecciones(secciones.filter(s => s.estante_id === parseInt(estanteId)));
      setSeccionId(''); // reset seccion
    } else {
      setFilteredSecciones([]);
      setSeccionId('');
    }
  }, [estanteId, secciones]);

  // Realizar búsqueda
  const handleBuscar = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const queryParams = new URLSearchParams();
      if (query) queryParams.append('query', query);
      if (codigoParte) queryParams.append('codigo_parte', codigoParte);
      if (nombre) queryParams.append('nombre', nombre);
      if (modeloId) queryParams.append('modelo_id', modeloId);
      if (estanteId) queryParams.append('estante_id', estanteId);
      if (seccionId) queryParams.append('seccion_id', seccionId);
      if (estado && estado !== 'Todos') queryParams.append('estado', estado);

      const res = await fetch(`http://localhost:5000/api/repuestos?${queryParams.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Error al buscar repuestos');
      const data = await res.json();
      setRepuestos(data);

      // Si hay un ID preseleccionado del dashboard, cargarlo
      if (selectedRepuestoId) {
        const matching = data.find(r => r.id === parseInt(selectedRepuestoId));
        if (matching) {
          handleVerDetalle(matching.id);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Escuchar cambio del selectedRepuestoId (dashboard)
  useEffect(() => {
    if (selectedRepuestoId) {
      handleBuscar().then(() => {
        handleVerDetalle(selectedRepuestoId);
      });
    } else {
      handleBuscar();
    }
  }, [selectedRepuestoId]);

  // Limpiar filtros
  const handleLimpiar = () => {
    setQuery('');
    setCodigoParte('');
    setNombre('');
    setModeloId('');
    setEstanteId('');
    setSeccionId('');
    setEstado('Todos');
    setSelectedRepuestoId(null);
    setSelectedRepuesto(null);
    setRepuestos([]);
  };

  // Cargar detalles de un repuesto particular
  const handleVerDetalle = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/repuestos/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Error al cargar detalle');
      const data = await res.json();
      setSelectedRepuesto(data);
      
      // Auto Scroll a detalle
      setTimeout(() => {
        document.getElementById('detalle-repuesto-seccion')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error(err);
      alert('No se pudo cargar el detalle del repuesto.');
    }
  };

  // Función rápida para imprimir Ficha Individual (Etiqueta 80x50mm)
  const handleImprimirFicha = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=400');
    if (!printWindow) {
      alert('Por favor, permite ventanas emergentes para imprimir la etiqueta.');
      return;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Ficha de Ubicación - ${selectedRepuesto.codigo_parte}</title>
          <style>
            body {
              font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
              margin: 0;
              padding: 10px;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 90vh;
            }
            .fiche-box {
              width: 80mm;
              height: 50mm;
              border: 3px double #000000;
              padding: 15px;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              box-sizing: border-box;
            }
            .header {
              text-align: center;
              font-size: 11px;
              font-weight: bold;
              border-bottom: 1px solid #000;
              padding-bottom: 3px;
              letter-spacing: 1px;
            }
            .code {
              font-size: 20px;
              font-weight: 900;
              text-align: center;
              margin: 5px 0;
              letter-spacing: 0.5px;
            }
            .name {
              font-size: 12px;
              font-weight: bold;
              text-align: center;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .footer {
              border-top: 1px dashed #000;
              padding-top: 5px;
              display: flex;
              justify-content: space-between;
              font-size: 9px;
            }
            .location-label {
              font-size: 16px;
              font-weight: 900;
              background-color: #000;
              color: #fff;
              padding: 2px 8px;
              border-radius: 3px;
            }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="fiche-box">
            <div class="header">DATASYSTEMS - REPUESTO</div>
            <div class="code">${selectedRepuesto.codigo_parte}</div>
            <div class="name">${selectedRepuesto.nombre.toUpperCase()}</div>
            <div class="footer">
              <div>STOCK: <strong>${selectedRepuesto.stock} U.</strong></div>
              <div class="location-label">${selectedRepuesto.codigo_ubicacion}</div>
            </div>
          </div>
        </body>
      </html>
    `;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Función para imprimir Resultados completos de Búsqueda
  const handleImprimirResultados = () => {
    window.print();
  };

  // Exportar a CSV de forma nativa en el cliente
  const handleExportarCSV = () => {
    if (repuestos.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Código de parte,Nombre,Modelos Compatibles,Stock,Estante,Sección,Ubicación,Estado\r\n";
    
    repuestos.forEach(r => {
      const modelosStr = r.modelos_compatibles ? r.modelos_compatibles.replace(/"/g, '""') : '';
      const row = [
        `"${r.codigo_parte}"`,
        `"${r.nombre}"`,
        `"${modelosStr}"`,
        r.stock,
        `"${r.estante_nombre || ''}"`,
        `"${r.seccion_nombre || ''}"`,
        `"${r.codigo_ubicacion || ''}"`,
        `"${r.estado}"`
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventario_busqueda_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* SECCIÓN NO IMPRIMIBLE PARA FILTROS */}
      <div className="no-print">
        <div className="panel-header">
          <h1>Buscar y Localizar Repuestos</h1>
          {user.rol !== 'Consulta' && (
            <button className="btn btn-primary" onClick={() => setPage('registrar')}>
              <Plus size={16} />
              Registrar Repuesto
            </button>
          )}
        </div>

        {/* 1. Barra de Búsqueda Principal (Fácil Acceso) */}
        <div className="card" style={{ padding: '1.75rem', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff' }}>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.75rem' }}>
            ¿Qué repuesto estás buscando?
          </h3>
          <div style={{ position: 'relative', display: 'flex', gap: '0.75rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>
                <Search size={20} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Escribe código de parte, fusor, placa, iR 1643..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{
                  paddingLeft: '2.75rem',
                  fontSize: '1.05rem',
                  height: '48px',
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
              />
            </div>
            <button className="btn btn-secondary" style={{ backgroundColor: '#ffffff', color: '#0f172a', fontWeight: 'bold', height: '48px', borderRadius: '8px' }} onClick={handleBuscar}>
              Buscar
            </button>
            <button className="btn btn-secondary" style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'transparent', color: '#ffffff', height: '48px', borderRadius: '8px' }} onClick={handleLimpiar}>
              <RotateCcw size={18} />
            </button>
          </div>
        </div>

        {/* 2. Filtros Avanzados */}
        <div className="card buscador-filters-card">
          <div className="card-title">Búsqueda y filtros avanzados</div>
          <form onSubmit={handleBuscar}>
            <div className="form-row" style={{ marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Código de parte</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej: FM2-HHHE-000"
                  value={codigoParte}
                  onChange={(e) => setCodigoParte(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Nombre del repuesto</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej: Fusor"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Modelo de equipo</label>
                <select
                  className="form-control"
                  value={modeloId}
                  onChange={(e) => setModeloId(e.target.value)}
                >
                  <option value="">Todos los modelos</option>
                  {modelos.map(m => (
                    <option key={m.id} value={m.id}>{m.fabricante} {m.modelo}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row" style={{ marginBottom: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label">Estante</label>
                <select
                  className="form-control"
                  value={estanteId}
                  onChange={(e) => setEstanteId(e.target.value)}
                >
                  <option value="">Todos los estantes</option>
                  {estantes.map(e => (
                    <option key={e.id} value={e.id}>{e.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Sección</label>
                <select
                  className="form-control"
                  value={seccionId}
                  onChange={(e) => setSeccionId(e.target.value)}
                  disabled={!estanteId}
                >
                  <option value="">{estanteId ? 'Todas las secciones' : 'Selecciona un estante primero'}</option>
                  {filteredSecciones.map(s => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Estado</label>
                <select
                  className="form-control"
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                >
                  <option value="Todos">Todos los estados</option>
                  <option value="Disponible">Disponible</option>
                  <option value="Stock bajo">Stock bajo</option>
                  <option value="Sin stock">Sin stock</option>
                  <option value="En reparación">En reparación</option>
                  <option value="Obsoleto">Obsoleto</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={handleLimpiar}>
                Limpiar Filtros
              </button>
              <button type="submit" className="btn btn-primary">
                Filtrar Resultados
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ENCABEZADO DE IMPRESIÓN A4 (SE MUESTRA SOLO EN PRINT) */}
      <div className="print-only print-header">
        <h1>DATASYSTEMS</h1>
        <h2>INVENTARIO DE REPUESTOS</h2>
        <div className="print-meta">
          <div>Fecha de impresión: {new Date().toLocaleDateString()}</div>
          <div>Filtros aplicados: {
            [
              query && `Búsqueda: ${query}`,
              codigoParte && `Código: ${codigoParte}`,
              nombre && `Nombre: ${nombre}`,
              estanteId && `Estante ID: ${estanteId}`,
              seccionId && `Sección ID: ${seccionId}`,
              estado !== 'Todos' && `Estado: ${estado}`
            ].filter(Boolean).join(' | ') || 'Ninguno'
          }</div>
        </div>
      </div>

      {/* 3. Tabla de Resultados */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="no-print">
          <div style={{ fontWeight: 600, color: '#0f172a' }}>
            Resultados encontrados ({repuestos.length})
          </div>
          {repuestos.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={handleExportarCSV}>
                <FileDown size={14} />
                Exportar CSV
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleImprimirResultados}>
                <Printer size={14} />
                Imprimir A4
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="pulse-indicator" style={{ animation: 'spin 1s linear infinite', backgroundColor: 'transparent', boxShadow: 'none' }} />
          </div>
        ) : repuestos.length === 0 ? (
          <div style={{ padding: '3rem', textClear: 'center', color: '#64748b', textAlign: 'center' }}>
            {query || codigoParte || nombre || estanteId ? 'No se encontraron repuestos que coincidan con los filtros.' : 'Utiliza el buscador superior para encontrar repuestos.'}
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Repuesto</th>
                  <th>Modelo compatible</th>
                  <th>Stock</th>
                  <th>Estante</th>
                  <th>Sección</th>
                  <th>Ubicación</th>
                  <th>Estado</th>
                  <th className="no-print">Acción</th>
                </tr>
              </thead>
              <tbody>
                {repuestos.map(rep => (
                  <tr key={rep.id}>
                    <td style={{ fontWeight: 'bold' }}>{rep.codigo_parte}</td>
                    <td>{rep.nombre}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {rep.modelos_compatibles || 'N/A'}
                    </td>
                    <td style={{ fontWeight: 600 }}>{rep.stock}</td>
                    <td>{rep.estante_nombre || '-'}</td>
                    <td>{rep.seccion_nombre || '-'}</td>
                    <td>
                      {rep.codigo_ubicacion ? (
                        <span className="location-badge">{rep.codigo_ubicacion}</span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Sin asignar</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${
                        rep.estado === 'Disponible' ? 'available' :
                        rep.estado === 'Stock bajo' ? 'low' :
                        rep.estado === 'Sin stock' ? 'out' :
                        rep.estado === 'En reparación' ? 'repair' : 'obsolete'
                      }`}>
                        {rep.estado}
                      </span>
                    </td>
                    <td className="no-print">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleVerDetalle(rep.id)}
                      >
                        <Eye size={14} />
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Vista Detallada (Aparece abajo al hacer Click en Ver) */}
      {selectedRepuesto && (
        <div id="detalle-repuesto-seccion" className="card" style={{ marginTop: '2rem', borderTop: '4px solid var(--primary-blue)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }} className="no-print">
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.4rem', fontWeight: 600, color: 'var(--primary-dark)' }}>
              Detalle del Repuesto: {selectedRepuesto.codigo_parte}
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {user.rol !== 'Consulta' && (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => {
                    setSelectedRepuestoId(selectedRepuesto.id);
                    setPage('movimientos');
                  }}>
                    Ajustar Stock
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => {
                    setSelectedRepuestoId(selectedRepuesto.id);
                    setPage('editar');
                  }}>
                    Editar Ficha
                  </button>
                </>
              )}
              <button className="btn btn-secondary btn-sm" onClick={handleImprimirFicha}>
                <Printer size={14} />
                Imprimir Etiqueta
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            {/* LADO IZQUIERDO: FICHA TÉCNICA */}
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Código de parte</span>
                <p style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-dark)' }}>{selectedRepuesto.codigo_parte}</p>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Nombre del Repuesto</span>
                <p style={{ fontSize: '1.15rem', fontWeight: 600 }}>{selectedRepuesto.nombre}</p>
              </div>

              {selectedRepuesto.descripcion && (
                <div style={{ marginBottom: '1rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Descripción</span>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{selectedRepuesto.descripcion}</p>
                </div>
              )}

              <div style={{ display: 'flex', gap: '2rem', marginBottom: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Stock Actual</span>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700, color: selectedRepuesto.stock === 0 ? 'var(--color-out)' : 'var(--text-primary)' }}>
                    {selectedRepuesto.stock} unidades
                  </p>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Estado</span>
                  <div>
                    <span className={`badge badge-${
                      selectedRepuesto.estado === 'Disponible' ? 'available' :
                      selectedRepuesto.estado === 'Stock bajo' ? 'low' :
                      selectedRepuesto.estado === 'Sin stock' ? 'out' :
                      selectedRepuesto.estado === 'En reparación' ? 'repair' : 'obsolete'
                    }`} style={{ fontSize: '0.8rem', padding: '4px 12px', marginTop: '0.25rem' }}>
                      {selectedRepuesto.estado}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Modelos Compatibles</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.35rem' }}>
                  {selectedRepuesto.modelos && selectedRepuesto.modelos.length > 0 ? (
                    selectedRepuesto.modelos.map(m => (
                      <span key={m.id} style={{ fontSize: '0.75rem', padding: '3px 8px', backgroundColor: '#f1f5f9', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                        {m.fabricante} {m.modelo}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>No definidos</span>
                  )}
                </div>
              </div>

              {selectedRepuesto.observaciones && (
                <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #cbd5e1' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Observaciones</span>
                  <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>{selectedRepuesto.observaciones}</p>
                </div>
              )}
            </div>

            {/* LADO DERECHO: UBICACIÓN Y MAPA */}
            <div>
              <div className="card" style={{ backgroundColor: '#f8fafc', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <MapPin size={22} style={{ color: 'var(--primary-blue)' }} />
                  <span style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--primary-dark)' }}>Ficha de Ubicación</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>ESTANTE</span>
                    <strong>{selectedRepuesto.estante_nombre || '-'}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>SECCIÓN</span>
                    <strong>{selectedRepuesto.seccion_nombre || '-'}</strong>
                  </div>
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Código Ubicación:</span>
                  <span className="location-badge" style={{ fontSize: '1rem' }}>{selectedRepuesto.codigo_ubicacion || 'N/A'}</span>
                </div>
              </div>

              {/* RENDERIZADO VISUAL DEL ESTANTE */}
              <ShelfVisual
                estanteId={selectedRepuesto.estante_id}
                seccionId={selectedRepuesto.seccion_id}
                estanteNombre={selectedRepuesto.estante_nombre}
                seccionNombre={selectedRepuesto.seccion_nombre}
                token={token}
              />
            </div>
          </div>

          {/* HISTORIAL DE MOVIMIENTOS */}
          <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.15rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--primary-dark)' }}>
              Historial de Movimientos de Stock
            </h3>
            <div className="table-container" style={{ border: '1px solid var(--border-color)', borderRadius: '8px' }}>
              {selectedRepuesto.movimientos && selectedRepuesto.movimientos.length > 0 ? (
                <table className="modern-table" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Cantidad</th>
                      <th>Stock Anterior</th>
                      <th>Stock Nuevo</th>
                      <th>Motivo</th>
                      <th>Operador</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRepuesto.movimientos.map(mov => (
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
                        <td>{mov.stock_anterior}</td>
                        <td style={{ fontWeight: 600 }}>{mov.stock_nuevo}</td>
                        <td>{mov.motivo || '-'}</td>
                        <td>{mov.usuario_nombre || 'Desconocido'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>
                  No se registran movimientos para este repuesto.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
