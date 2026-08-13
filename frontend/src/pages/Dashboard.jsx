import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Package, CheckCircle2, AlertTriangle, XOctagon, MapPin, Loader2, ArrowRight } from 'lucide-react';

const COLORS = ['#2563eb', '#10b981', '#f97316', '#8b5cf6', '#06b6d4', '#e11d48', '#d97706'];

export default function Dashboard({ token, setPage, setSelectedRepuestoId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/reportes/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!res.ok) throw new Error('Error al cargar datos del dashboard');
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [token]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <Loader2 size={40} className="pulse-indicator" style={{ animation: 'spin 1s linear infinite', backgroundColor: 'transparent', boxShadow: 'none' }} />
        <span style={{ color: '#64748b' }}>Cargando estadísticas del depósito...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ borderColor: '#fee2e2', backgroundColor: '#fef2f2', color: '#ef4444', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <AlertTriangle size={24} />
        <div>
          <h3>Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const { tarjetas, graficos } = data;

  // Manejar click para ver detalle de repuesto
  const handleVerRepuesto = (id) => {
    setSelectedRepuestoId(id);
    setPage('buscar');
  };

  return (
    <div>
      <div className="panel-header">
        <h1>Dashboard General</h1>
        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Datos actualizados en tiempo real</span>
      </div>

      {/* METRIC CARDS */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2rem'
      }}>
        {/* TOTAL */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: 0 }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <Package size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Total Repuestos</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' }}>{tarjetas.total}</div>
          </div>
        </div>

        {/* DISPONIBLES */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: 0 }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#ecfdf5', color: '#10b981' }}>
            <CheckCircle2 size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Disponibles</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' }}>{tarjetas.disponibles}</div>
          </div>
        </div>

        {/* STOCK BAJO */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: 0 }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#fff7ed', color: '#f97316' }}>
            <AlertTriangle size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Stock Bajo</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' }}>{tarjetas.stockBajo}</div>
          </div>
        </div>

        {/* SIN STOCK */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: 0 }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#fef2f2', color: '#ef4444' }}>
            <XOctagon size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Sin Stock</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' }}>{tarjetas.sinStock}</div>
          </div>
        </div>

        {/* UBICACIONES */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: 0 }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#faf5ff', color: '#8b5cf6' }}>
            <MapPin size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Ubicaciones Usadas</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a' }}>{tarjetas.ubicacionesUsadas}</div>
          </div>
        </div>
      </div>

      {/* GRÁFICOS CONTAINER */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* GRÁFICO CATEGORÍA */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Repuestos por Categoría</div>
          {graficos.porCategoria.length === 0 ? (
            <div style={{ height: '240px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#64748b' }}>
              No hay datos suficientes
            </div>
          ) : (
            <div style={{ height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graficos.porCategoria}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(37, 99, 235, 0.04)' }} />
                  <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* GRÁFICO ESTANTES */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Repuestos por Estante</div>
          {graficos.porEstante.length === 0 ? (
            <div style={{ height: '240px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#64748b' }}>
              No hay datos suficientes
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={graficos.porEstante}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {graficos.porEstante.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingRight: '1.5rem', fontSize: '0.8rem' }}>
                {graficos.porEstante.map((entry, index) => (
                  <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '20%', backgroundColor: COLORS[index % COLORS.length] }} />
                    <span style={{ fontWeight: 500 }}>{entry.name}:</span>
                    <span style={{ color: '#64748b' }}>{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ALERTAS Y RECIENTES */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* TABLA DE CRÍTICOS / ALERTA STOCK */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title" style={{ color: '#ef4444' }}>
            <AlertTriangle size={20} />
            Alertas Críticas de Inventario
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            {graficos.stockBajoDetalle.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                Perfecto: No hay repuestos con stock bajo.
              </div>
            ) : (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Nombre</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {graficos.stockBajoDetalle.map(rep => (
                    <tr key={rep.id}>
                      <td style={{ fontWeight: 'bold' }}>{rep.codigo_parte}</td>
                      <td>{rep.nombre}</td>
                      <td>
                        <span style={{ fontWeight: 600, color: rep.stock === 0 ? 'var(--color-out)' : 'var(--color-low)' }}>
                          {rep.stock}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', marginLeft: '0.25rem' }}>
                          / min {rep.stock_minimo}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${rep.estado === 'Sin stock' ? 'out' : 'low'}`}>
                          {rep.estado}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleVerRepuesto(rep.id)}
                          style={{ padding: '4px 8px' }}
                        >
                          Localizar
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* UBICACIONES MAS USADAS */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Densidad de Repuestos por Ubicación</div>
          {graficos.porUbicacion.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
              No hay ubicaciones registradas
            </div>
          ) : (
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graficos.porUbicacion} layout="vertical">
                  <XAxis type="number" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
