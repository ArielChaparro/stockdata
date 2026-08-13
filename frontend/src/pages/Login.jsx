import React, { useState } from 'react';
import { KeyRound, User, Lock, AlertTriangle } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!usuario.trim() || !clave.trim()) {
      setError('Por favor, ingresa tu usuario y contraseña.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ usuario, clave }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al iniciar sesión');
      }

      // Guardar token y usuario
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message || 'Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3), 0 10px 10px -5px rgba(0,0,0,0.2)',
        width: '100%',
        maxWidth: '420px',
        overflow: 'hidden',
        animation: 'fadeIn 0.5s ease'
      }}>
        {/* Banner Superior */}
        <div style={{
          backgroundColor: '#2563eb',
          color: '#ffffff',
          padding: '2rem 1.5rem',
          textAlign: 'center',
          position: 'relative'
        }}>
          <div style={{
            position: 'absolute',
            top: 0, right: 0, bottom: 0, left: 0,
            background: 'radial-gradient(circle at top right, rgba(255,255,255,0.15) 0%, transparent 60%)'
          }} />
          <h2 style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: '1.75rem',
            fontWeight: '700',
            letterSpacing: '0.05em',
            marginBottom: '0.25rem'
          }}>DATASYSTEMS</h2>
          <p style={{
            fontSize: '0.85rem',
            opacity: 0.8,
            textTransform: 'uppercase',
            letterSpacing: '0.1em'
          }}>Depósito Técnico</p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} style={{ padding: '2rem 1.75rem' }}>
          <h3 style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#0f172a',
            marginBottom: '1.5rem',
            textAlign: 'center'
          }}>Iniciar Sesión</h3>

          {error && (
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
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="usuario">Usuario</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b'
              }}>
                <User size={18} />
              </span>
              <input
                id="usuario"
                type="text"
                className="form-control"
                placeholder="Ej: tecnico"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label" htmlFor="clave">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b'
              }}>
                <Lock size={18} />
              </span>
              <input
                id="clave"
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '0.95rem',
              borderRadius: '8px',
              justifyContent: 'center',
              boxShadow: '0 4px 6px -1px rgba(37,99,235,0.2)'
            }}
            disabled={loading}
          >
            {loading ? 'Validando...' : 'Ingresar al Depósito'}
          </button>
        </form>
      </div>
    </div>
  );
}
