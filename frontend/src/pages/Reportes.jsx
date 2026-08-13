import React, { useState, useEffect } from 'react';
import { Printer, FileDown, Layers, MapPin, FileX, Loader2 } from 'lucide-react';

export default function Reportes({ token, initialReportType = 'general' }) {
  const [reportType, setReportType] = useState(initialReportType); // 'general', 'ubicacion', 'sin-ubicacion'
  
  // Filtros
  const [estanteId, setEstanteId] = useState('');
  const [estantes, setEstantes] = useState([]);
  
  // Datos
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Sincronizar con prop inicial si cambia
  useEffect(() => {
    setReportType(initialReportType);
  }, [initialReportType]);

  // Cargar lista de estantes para filtro
  useEffect(() => {
    const fetchEstantes = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/ubicaciones/estantes', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setEstantes(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchEstantes();
  }, [token]);

  // Cargar datos del reporte
  const loadReportData = async () => {
    setLoading(true);
    setError('');
    try {
      let endpoint = '';
      if (reportType === 'general') {
        endpoint = 'inventario-general';
      } else if (reportType === 'ubicacion') {
        endpoint = `repuestos-por-ubicacion${estanteId ? `?estante_id=${estanteId}` : ''}`;
      } else if (reportType === 'sin-ubicacion') {
        endpoint = 'repuestos-sin-ubicacion';
      }

      const res = await fetch(`http://localhost:5000/api/reportes/${endpoint}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Error al cargar reporte');
      const data = await res.json();
      setReportData(data);
    } catch (err) {
      setError(err.message || 'No se pudo generar el reporte.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, [reportType, estanteId, token]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (reportData.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    
    if (reportType === 'general') {
      csvContent += "Código de parte,Nombre,Categoría,Fabricante,Stock,Stock Mínimo,Estado,Estante,Sección,Código Ubicación,Modelos\r\n";
      reportData.forEach(r => {
        csvContent += [
          `"${r.codigo_parte}"`, `"${r.nombre}"`, `"${r.categoria || 'Sin categoría'}"`,
          `"${r.fabricante || ''}"`, r.stock, r.stock_minimo, `"${r.estado}"`,
          `"${r.estante || ''}"`, `"${r.seccion || ''}"`, `"${r.codigo_ubicacion || ''}"`,
          `"${r.modelos || ''}"`
        ].join(",") + "\r\n";
      });
    } else if (reportType === 'ubicacion') {
      csvContent += "Código de parte,Nombre,Stock,Estado,Estante,Sección,Código Ubicación\r\n";
      reportData.forEach(r => {
        csvContent += [
          `"${r.codigo_parte}"`, `"${r.nombre}"`, r.stock, `"${r.estado}"`,
          `"${r.estante}"`, `"${r.seccion}"`, `"${r.codigo_ubicacion}"`
        ].join(",") + "\r\n";
      });
    } else {
      csvContent += "Código de parte,Nombre,Categoría,Stock,Estado\r\n";
      reportData.forEach(r => {
        csvContent += [
          `"${r.codigo_parte}"`, `"${r.nombre}"`, `"${r.categoria || 'Sin categoría'}"`,
          r.stock, `"${r.estado}"`
        ].join(",") + "\r\n";
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `reporte_${reportType}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* NO IMPRIMIBLE: CONTROL DE REPORTES */}
      <div className="no-print">
        <div className="panel-header">
          <h1>Reportes y Consultas de Inventario</h1>
        </div>

        {/* SELECTOR DE REPORTE */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <button className={`btn ${reportType === 'general' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setReportType('general')}>
            <Layers size={16} /> Inventario General
          </button>
          <button className={`btn ${reportType === 'ubicacion' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setReportType('ubicacion')}>
            <MapPin size={16} /> Por Ubicación Física
          </button>
          <button className={`btn ${reportType === 'sin-ubicacion' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setReportType('sin-ubicacion')}>
            <FileX size={16} /> Sin Ubicación Asignada
          </button>
        </div>

        {/* FILTROS ADICIONALES (POR UBICACION) */}
        {reportType === 'ubicacion' && (
          <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Filtrar por estante:</span>
            <select
              className="form-control"
              value={estanteId}
              onChange={(e) => setEstanteId(e.target.value)}
              style={{ maxWidth: '240px' }}
            >
              <option value="">Todos los estantes</option>
              {estantes.map(e => (
                <option key={e.id} value={e.id}>{e.nombre}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* CABECERA EXCLUSIVA PARA LA IMPRESIÓN */}
      <div className="print-only print-header">
        <h1>DATASYSTEMS</h1>
        <h2>
          {reportType === 'general' && 'INVENTARIO GENERAL DE REPUESTOS'}
          {reportType === 'ubicacion' && 'REPORTE DE REPUESTOS POR UBICACIÓN'}
          {reportType === 'sin-ubicacion' && 'REPORTE DE REPUESTOS SIN UBICACIÓN'}
        </h2>
        <div className="print-meta">
          <div>Fecha de reporte: {new Date().toLocaleDateString()}</div>
          {reportType === 'ubicacion' && estanteId && (
            <div>Estante seleccionado: {estantes.find(e => e.id === parseInt(estanteId))?.nombre}</div>
          )}
          <div>Total registros: {reportData.length}</div>
        </div>
      </div>

      {/* TABLA DE RESULTADOS */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="no-print">
          <div style={{ fontWeight: 600, color: '#0f172a' }}>
            {reportType === 'general' && 'Inventario Completo'}
            {reportType === 'ubicacion' && 'Repuestos Localizados'}
            {reportType === 'sin-ubicacion' && 'Partes sin Asignación'}
            <span style={{ color: '#64748b', fontSize: '0.85rem', marginLeft: '0.5rem' }}>({reportData.length} filas)</span>
          </div>
          {reportData.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <FileDown size={14} /> Exportar CSV
              </button>
              <button className="btn btn-primary btn-sm" onClick={handlePrint}>
                <Printer size={14} /> Imprimir A4
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="pulse-indicator" style={{ animation: 'spin 1s linear infinite', backgroundColor: 'transparent', boxShadow: 'none' }} />
          </div>
        ) : error ? (
          <div style={{ padding: '2rem', color: '#ef4444', textAlign: 'center' }}>{error}</div>
        ) : reportData.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>No se encontraron registros para este reporte.</div>
        ) : (
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            {reportType === 'general' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Repuesto</th>
                    <th>Categoría</th>
                    <th>Marca</th>
                    <th>Stock</th>
                    <th>Ubicación</th>
                    <th>Estado</th>
                    <th>Modelos Compatibles</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((r, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 'bold' }}>{r.codigo_parte}</td>
                      <td>{r.nombre}</td>
                      <td>{r.categoria || '-'}</td>
                      <td>{r.fabricante || '-'}</td>
                      <td style={{ fontWeight: 600 }}>{r.stock}</td>
                      <td>
                        {r.codigo_ubicacion ? (
                          <span className="location-badge">{r.codigo_ubicacion}</span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>Sin asignar</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge badge-${
                          r.estado === 'Disponible' ? 'available' :
                          r.estado === 'Stock bajo' ? 'low' :
                          r.estado === 'Sin stock' ? 'out' :
                          r.estado === 'En reparación' ? 'repair' : 'obsolete'
                        }`}>
                          {r.estado}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748b', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.modelos || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'ubicacion' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Ubicación</th>
                    <th>Estante</th>
                    <th>Sección</th>
                    <th>Código de parte</th>
                    <th>Repuesto</th>
                    <th>Stock</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((r, idx) => (
                    <tr key={idx}>
                      <td><span className="location-badge">{r.codigo_ubicacion}</span></td>
                      <td>{r.estante}</td>
                      <td>Sección {r.seccion}</td>
                      <td style={{ fontWeight: 'bold' }}>{r.codigo_parte}</td>
                      <td>{r.nombre}</td>
                      <td style={{ fontWeight: 600 }}>{r.stock}</td>
                      <td>
                        <span className={`badge badge-${
                          r.estado === 'Disponible' ? 'available' :
                          r.estado === 'Stock bajo' ? 'low' :
                          r.estado === 'Sin stock' ? 'out' :
                          r.estado === 'En reparación' ? 'repair' : 'obsolete'
                        }`}>
                          {r.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'sin-ubicacion' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Repuesto</th>
                    <th>Categoría</th>
                    <th>Stock</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((r, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 'bold' }}>{r.codigo_parte}</td>
                      <td>{r.nombre}</td>
                      <td>{r.categoria || '-'}</td>
                      <td style={{ fontWeight: 600 }}>{r.stock}</td>
                      <td>
                        <span className={`badge badge-${
                          r.estado === 'Disponible' ? 'available' :
                          r.estado === 'Stock bajo' ? 'low' :
                          r.estado === 'Sin stock' ? 'out' :
                          r.estado === 'En reparación' ? 'repair' : 'obsolete'
                        }`}>
                          {r.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
