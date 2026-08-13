import React from 'react';
import { 
  LayoutDashboard, Search, Layers, MapPin, PlusCircle, 
  Edit, ArrowLeftRight, FileSpreadsheet, Map, FileX, LogOut, Package, User
} from 'lucide-react';

export default function Sidebar({ page, setPage, user, onLogout }) {
  const currentYear = new Date().getFullYear();

  const handleNav = (targetPage) => {
    setPage(targetPage);
  };

  return (
    <aside style={{
      width: '260px',
      backgroundColor: 'var(--bg-sidebar)',
      color: '#94a3b8',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 100,
      borderRight: '1px solid #1e293b',
      boxShadow: '4px 0 10px rgba(0,0,0,0.1)'
    }} className="no-print">
      {/* Cabecera Sidebar */}
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid #1e293b',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        color: '#ffffff'
      }}>
        <div style={{ backgroundColor: 'var(--primary-blue)', padding: '0.5rem', borderRadius: '8px' }}>
          <Package size={20} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, letterSpacing: '0.05em', fontFamily: "'Outfit', sans-serif" }}>
            DATASYSTEMS
          </h2>
          <span style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>
            Gestión Depósito
          </span>
        </div>
      </div>

      {/* Menú de Navegación */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
        
        {/* GRUPO DEPÓSITO */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', paddingLeft: '0.75rem', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
            DEPÓSITO
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <button 
              className={`sidebar-link ${page === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleNav('dashboard')}
            >
              <LayoutDashboard size={18} />
              Dashboard
            </button>
            <button 
              className={`sidebar-link ${page === 'buscar' ? 'active' : ''}`}
              onClick={() => handleNav('buscar')}
            >
              <Search size={18} />
              Buscar repuestos
            </button>
            <button 
              className={`sidebar-link ${page === 'reporte-general' ? 'active' : ''}`}
              onClick={() => handleNav('reporte-general')}
            >
              <Layers size={18} />
              Inventario
            </button>
            <button 
              className={`sidebar-link ${page === 'ubicaciones' ? 'active' : ''}`}
              onClick={() => handleNav('ubicaciones')}
            >
              <MapPin size={18} />
              Ubicaciones
            </button>
          </nav>
        </div>

        {/* GRUPO GESTIÓN */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', paddingLeft: '0.75rem', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
            GESTIÓN
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {user.rol !== 'Consulta' && (
              <>
                <button 
                  className={`sidebar-link ${page === 'registrar' ? 'active' : ''}`}
                  onClick={() => handleNav('registrar')}
                >
                  <PlusCircle size={18} />
                  Registrar repuesto
                </button>
                <button 
                  className={`sidebar-link ${page === 'editar' ? 'active' : ''}`}
                  onClick={() => handleNav('editar')}
                >
                  <Edit size={18} />
                  Editar repuesto
                </button>
                <button 
                  className={`sidebar-link ${page === 'movimientos' ? 'active' : ''}`}
                  onClick={() => handleNav('movimientos')}
                >
                  <ArrowLeftRight size={18} />
                  Movimientos
                </button>
              </>
            )}
            {/* Si es rol Consulta, estas opciones aparecen deshabilitadas o no se muestran */}
            {user.rol === 'Consulta' && (
              <span style={{ fontSize: '0.8rem', paddingLeft: '0.75rem', fontStyle: 'italic', color: '#475569' }}>
                Acciones restringidas
              </span>
            )}
          </nav>
        </div>

        {/* GRUPO REPORTES */}
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', paddingLeft: '0.75rem', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
            REPORTES
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <button 
              className={`sidebar-link ${page === 'reporte-general' ? 'active' : ''}`}
              onClick={() => handleNav('reporte-general')}
            >
              <FileSpreadsheet size={18} />
              Inventario general
            </button>
            <button 
              className={`sidebar-link ${page === 'reporte-ubicacion' ? 'active' : ''}`}
              onClick={() => handleNav('reporte-ubicacion')}
            >
              <Map size={18} />
              Repuestos por ubicación
            </button>
            <button 
              className={`sidebar-link ${page === 'reporte-sin-ubicacion' ? 'active' : ''}`}
              onClick={() => handleNav('reporte-sin-ubicacion')}
            >
              <FileX size={18} />
              Repuestos sin ubicación
            </button>
          </nav>
        </div>

      </div>

      {/* Pie de Página con Info de Usuario y Cierre de Sesión */}
      <div style={{
        borderTop: '1px solid #1e293b',
        padding: '1rem',
        backgroundColor: '#0b0f19'
      }}>
        {/* Info del Usuario Logueado */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <div style={{
            backgroundColor: '#1e293b',
            color: '#fff',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <User size={16} />
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user.nombre}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
              Rol: {user.rol}
            </div>
          </div>
        </div>

        <button 
          onClick={onLogout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: 'transparent',
            border: '1px solid #1e293b',
            borderRadius: '6px',
            padding: '0.5rem',
            color: '#ef4444',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 500,
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.08)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          <LogOut size={14} />
          Cerrar Sesión
        </button>

        <div style={{
          textAlign: 'center',
          fontSize: '0.625rem',
          color: '#475569',
          marginTop: '1rem',
          borderTop: '1px solid rgba(255,255,255,0.02)',
          paddingTop: '0.5rem'
        }}>
          <div>Datasystems © {currentYear}</div>
          <div style={{ fontWeight: 600, color: '#334155' }}>Sistema de Gestión de Repuestos</div>
        </div>
      </div>

      {/* Estilos locales para los enlaces de barra lateral */}
      <style>{`
        .sidebar-link {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.625rem 0.75rem;
          border: none;
          background-color: transparent;
          color: #94a3b8;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.85rem;
          font-weight: 500;
          text-align: left;
          transition: all 0.2s ease;
        }
        .sidebar-link:hover {
          color: #ffffff;
          background-color: rgba(255, 255, 255, 0.03);
        }
        .sidebar-link.active {
          color: #ffffff;
          background-color: var(--primary-blue);
        }
      `}</style>
    </aside>
  );
}
