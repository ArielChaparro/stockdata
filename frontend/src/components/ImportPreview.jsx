import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';

export default function ImportPreview({ token, setPage }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewData(null);
      setError('');
      setSuccessMsg('');
    }
  };

  // Enviar archivo al backend para pre-validación (confirmar = false)
  const handlePreview = async () => {
    if (!file) {
      setError('Por favor, selecciona un archivo.');
      return;
    }

    setLoading(true);
    setError('');
    setPreviewData(null);
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('archivo', file);
    formData.append('confirmar', 'false');

    try {
      const res = await fetch('http://localhost:5000/api/repuestos/importar', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al validar el archivo.');

      setPreviewData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Confirmar e importar registros válidos en base de datos (confirmar = true)
  const handleConfirmarImportacion = async () => {
    if (!file || !previewData) return;

    setImporting(true);
    setError('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('archivo', file);
    formData.append('confirmar', 'true');

    try {
      const res = await fetch('http://localhost:5000/api/repuestos/importar', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar los registros.');

      setSuccessMsg(data.message);
      setFile(null);
      setPreviewData(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      // Redirigir al buscador en 2 segundos
      setTimeout(() => {
        setPage('buscar');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">Carga e Importación Masiva (Excel/CSV)</div>
      
      {error && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fee2e2',
          color: '#ef4444',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          marginBottom: '1.25rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center'
        }}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div style={{
          backgroundColor: '#ecfdf5',
          border: '1px solid #d1fae5',
          color: '#10b981',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          fontWeight: 600,
          marginBottom: '1.25rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center'
        }}>
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* ÁREA DE UPLOAD */}
      <div style={{
        border: '2px dashed var(--border-color)',
        borderRadius: '8px',
        padding: '2rem 1rem',
        textAlign: 'center',
        backgroundColor: '#f8fafc',
        marginBottom: '1.5rem',
        cursor: 'pointer'
      }} onClick={() => fileInputRef.current.click()}>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx, .xls, .csv"
          style={{ display: 'none' }}
        />
        <Upload size={32} style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
        {file ? (
          <div>
            <p style={{ fontWeight: 600, color: 'var(--primary-dark)', fontSize: '0.95rem' }}>{file.name}</p>
            <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{(file.size / 1024).toFixed(1)} KB - Haz click para cambiar de archivo</p>
          </div>
        ) : (
          <div>
            <p style={{ fontWeight: 500, fontSize: '0.9rem' }}>Arrastra o selecciona tu archivo Excel o CSV</p>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Columnas requeridas: Código de parte, Nombre, Estante, Sección, Stock</p>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setFile(null);
            setPreviewData(null);
            setError('');
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
          disabled={loading || importing}
        >
          Limpiar
        </button>
        <button
          className="btn btn-primary"
          onClick={handlePreview}
          disabled={!file || loading || importing}
        >
          {loading ? (
            <>
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              Procesando archivo...
            </>
          ) : 'Subir y Validar'}
        </button>
      </div>

      {/* DETALLES DE VISTA PREVIA Y VALIDACIÓN */}
      {previewData && (
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          
          {/* Tarjeta de Resumen */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#f1f5f9', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Registros Encontrados</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary-dark)' }}>{previewData.resumen.encontrados}</div>
            </div>
            
            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#ecfdf5', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#10b981', textTransform: 'uppercase' }}>Registros Válidos</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>{previewData.resumen.validos}</div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#fef2f2', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#ef4444', textTransform: 'uppercase' }}>Registros con Error</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>{previewData.resumen.errores}</div>
            </div>
          </div>

          {/* Advertencia si hay errores */}
          {previewData.resumen.errores > 0 ? (
            <div className="card" style={{ borderColor: '#fee2e2', backgroundColor: '#fef2f2', color: '#ef4444', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <AlertTriangle size={20} />
              <div style={{ fontSize: '0.85rem' }}>
                <strong>No es posible realizar la importación.</strong> Se detectaron {previewData.resumen.errores} filas con inconsistencias en el depósito (ej. estante inexistente, código duplicado o celdas obligatorias vacías). Corrige los errores en tu planilla y vuelve a subir el archivo.
              </div>
            </div>
          ) : (
            <div className="card" style={{ borderColor: '#d1fae5', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <CheckCircle2 size={20} />
              <div style={{ fontSize: '0.85rem' }}>
                <strong>Planilla validada al 100%.</strong> Todos los repuestos, ubicaciones, estantes y códigos son correctos. Ya puedes confirmar la carga masiva.
              </div>
            </div>
          )}

          {/* Grilla de Vista Previa */}
          <div className="table-container" style={{ maxHeight: '350px', overflowY: 'auto' }}>
            <table className="modern-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Estante</th>
                  <th>Sección</th>
                  <th>Stock</th>
                  <th>Resultado / Errores</th>
                </tr>
              </thead>
              <tbody>
                {previewData.registros.map((reg, idx) => (
                  <tr key={idx} style={!reg.valido ? { backgroundColor: '#fff5f5' } : {}}>
                    <td><strong>{reg.fila}</strong></td>
                    <td style={{ fontWeight: 'bold' }}>{reg.codigo_parte || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>Vacío</span>}</td>
                    <td>{reg.nombre || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>Vacío</span>}</td>
                    <td>{reg.categoria}</td>
                    <td>{reg.estante || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>Vacío</span>}</td>
                    <td>{reg.seccion || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>Vacío</span>}</td>
                    <td>{reg.stock}</td>
                    <td>
                      {reg.valido ? (
                        <span style={{ color: '#10b981', fontWeight: 600, display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                          <CheckCircle2 size={14} /> Válido
                        </span>
                      ) : (
                        <div style={{ color: '#ef4444', fontSize: '0.75rem' }}>
                          {reg.errores.map((errText, errIdx) => (
                            <div key={errIdx} style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', marginBottom: '0.1rem' }}>
                              <AlertTriangle size={12} />
                              {errText}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* BOTÓN CONFIRMAR */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <button
              className="btn btn-primary"
              onClick={handleConfirmarImportacion}
              disabled={previewData.resumen.errores > 0 || importing}
              style={previewData.resumen.errores > 0 ? { cursor: 'not-allowed', opacity: 0.6 } : {}}
            >
              {importing ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  Importando registros...
                </>
              ) : (
                <>
                  Confirmar e Importar {previewData.resumen.validos} Repuestos
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
