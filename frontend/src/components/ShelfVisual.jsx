import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function ShelfVisual({ estanteId, seccionId, estanteNombre, seccionNombre, token }) {
  const [secciones, setSecciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!estanteId) return;

    const fetchSecciones = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`http://localhost:5000/api/ubicaciones/estantes/${estanteId}/secciones`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!res.ok) throw new Error('Error al cargar secciones del estante');
        const data = await res.json();
        setSecciones(data);
      } catch (err) {
        console.error(err);
        setError('No se pudo cargar el mapa del estante.');
      } finally {
        setLoading(false);
      }
    };

    fetchSecciones();
  }, [estanteId, token]);

  if (!estanteId || !seccionId) {
    return (
      <div className="shelf-visual-container" style={{ textAlign: 'center', color: '#64748b' }}>
        No hay ubicación física definida para este repuesto.
      </div>
    );
  }

  return (
    <div className="shelf-visual-container">
      <div className="shelf-title">
        📍 Ubicación Física: {estanteNombre || `Estante ${estanteId}`}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
          <Loader2 className="pulse-indicator" style={{ animation: 'spin 1s linear infinite', backgroundColor: 'transparent', boxShadow: 'none' }} />
        </div>
      ) : error ? (
        <div style={{ color: '#ef4444', textAlign: 'center', fontSize: '0.85rem' }}>{error}</div>
      ) : (
        <div>
          <div className="shelf-grid">
            {secciones.map((sec) => {
              const isActive = sec.id === seccionId;
              return (
                <div 
                  key={sec.id} 
                  className={`shelf-section-box ${isActive ? 'active' : ''}`}
                >
                  <span className="section-label">Sección</span>
                  <span className="section-name">{sec.nombre}</span>
                  {isActive && (
                    <>
                      <div className="pulse-indicator" />
                      <span className="section-active-text">REPUESTO</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.8rem', color: '#64748b' }}>
            Esquema del depósito. Dirígete a la sección resaltada en color azul.
          </p>
        </div>
      )}
    </div>
  );
}
