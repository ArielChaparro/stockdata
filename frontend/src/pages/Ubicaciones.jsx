import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Layers, MapPin, Tags, MonitorPlay, Save, Check } from 'lucide-react';

export default function Ubicaciones({ token, user }) {
  // Tabs: 'estantes', 'secciones', 'categorias', 'modelos'
  const [activeTab, setActiveTab] = useState('estantes');

  // Listas de datos
  const [estantes, setEstantes] = useState([]);
  const [secciones, setSecciones] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [modelos, setModelos] = useState([]);

  // States de carga
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulario Estante
  const [estanteId, setEstanteId] = useState(null);
  const [estanteNombre, setEstanteNombre] = useState('');
  const [estanteDesc, setEstanteDesc] = useState('');
  const [estanteActivo, setEstanteActivo] = useState(true);

  // Formulario Sección
  const [seccionId, setSeccionId] = useState(null);
  const [seccionEstanteId, setSeccionEstanteId] = useState('');
  const [seccionNombre, setSeccionNombre] = useState('');
  const [seccionDesc, setSeccionDesc] = useState('');
  const [seccionActivo, setSeccionActivo] = useState(true);

  // Formulario Categoría
  const [catId, setCatId] = useState(null);
  const [catNombre, setCatNombre] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catActivo, setCatActivo] = useState(true);

  // Formulario Modelo
  const [modId, setModId] = useState(null);
  const [modModelo, setModModelo] = useState('');
  const [modFabricante, setModFabricante] = useState('Canon');
  const [modDesc, setModDesc] = useState('');

  // Cargar datos
  const fetchData = async () => {
    setLoading(true);
    setError('');
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const [resEst, resSec, resCat, resMod] = await Promise.all([
        fetch('http://localhost:5000/api/ubicaciones/estantes', { headers }),
        fetch('http://localhost:5000/api/ubicaciones/secciones', { headers }),
        fetch('http://localhost:5000/api/categorias', { headers }),
        fetch('http://localhost:5000/api/modelos', { headers })
      ]);

      const [ests, secs, cats, mods] = await Promise.all([
        resEst.json(),
        resSec.json(),
        resCat.json(),
        resMod.json()
      ]);

      setEstantes(ests);
      setSecciones(secs);
      setCategorias(cats);
      setModelos(mods);
    } catch (err) {
      setError('Error al conectar con la base de datos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 2000);
  };

  // --- CRUD ESTANTES ---
  const handleGuardarEstante = async (e) => {
    e.preventDefault();
    if (!estanteNombre.trim()) return;

    const payload = { nombre: estanteNombre.trim(), descripcion: estanteDesc };
    if (estanteId) payload.activo = estanteActivo;

    try {
      const url = estanteId 
        ? `http://localhost:5000/api/ubicaciones/estantes/${estanteId}`
        : 'http://localhost:5000/api/ubicaciones/estantes';
      const method = estanteId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      showSuccess(estanteId ? 'Estante actualizado.' : 'Estante creado.');
      setEstanteId(null);
      setEstanteNombre('');
      setEstanteDesc('');
      setEstanteActivo(true);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditarEstante = (est) => {
    setEstanteId(est.id);
    setEstanteNombre(est.nombre);
    setEstanteDesc(est.descripcion || '');
    setEstanteActivo(est.activo);
  };

  // --- CRUD SECCIONES ---
  const handleGuardarSeccion = async (e) => {
    e.preventDefault();
    if (!seccionNombre.trim() || !seccionEstanteId) return;

    const payload = { 
      estante_id: parseInt(seccionEstanteId), 
      nombre: seccionNombre.trim().toUpperCase(), 
      descripcion: seccionDesc 
    };
    if (seccionId) payload.activo = seccionActivo;

    try {
      const url = seccionId 
        ? `http://localhost:5000/api/ubicaciones/secciones/${seccionId}`
        : 'http://localhost:5000/api/ubicaciones/secciones';
      const method = seccionId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      showSuccess(seccionId ? 'Sección actualizada.' : 'Sección creada.');
      setSeccionId(null);
      setSeccionEstanteId('');
      setSeccionNombre('');
      setSeccionDesc('');
      setSeccionActivo(true);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditarSeccion = (sec) => {
    setSeccionId(sec.id);
    setSeccionEstanteId(sec.estante_id);
    setSeccionNombre(sec.nombre);
    setSeccionDesc(sec.descripcion || '');
    setSeccionActivo(sec.activo);
  };

  // --- CRUD CATEGORÍAS ---
  const handleGuardarCategoria = async (e) => {
    e.preventDefault();
    if (!catNombre.trim()) return;

    const payload = { nombre: catNombre.trim(), descripcion: catDesc };
    if (catId) payload.activo = catActivo;

    try {
      const url = catId 
        ? `http://localhost:5000/api/categorias/${catId}`
        : 'http://localhost:5000/api/categorias';
      const method = catId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      showSuccess(catId ? 'Categoría actualizada.' : 'Categoría creada.');
      setCatId(null);
      setCatNombre('');
      setCatDesc('');
      setCatActivo(true);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditarCategoria = (c) => {
    setCatId(c.id);
    setCatNombre(c.nombre);
    setCatDesc(c.descripcion || '');
    setCatActivo(c.activo);
  };

  // --- CRUD MODELOS ---
  const handleGuardarModelo = async (e) => {
    e.preventDefault();
    if (!modModelo.trim() || !modFabricante.trim()) return;

    const payload = { 
      modelo: modModelo.trim(), 
      fabricante: modFabricante.trim(), 
      descripcion: modDesc 
    };

    try {
      const url = modId 
        ? `http://localhost:5000/api/modelos/${modId}`
        : 'http://localhost:5000/api/modelos';
      const method = modId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      showSuccess(modId ? 'Modelo actualizado.' : 'Modelo creado.');
      setModId(null);
      setModModelo('');
      setModFabricante('Canon');
      setModDesc('');
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditarModelo = (m) => {
    setModId(m.id);
    setModModelo(m.modelo);
    setModFabricante(m.fabricante);
    setModDesc(m.descripcion || '');
  };

  return (
    <div>
      <div className="panel-header">
        <h1>Gestión de Ubicaciones y Catálogos</h1>
      </div>

      {error && (
        <div className="card" style={{ borderColor: '#fee2e2', backgroundColor: '#fef2f2', color: '#ef4444', marginBottom: '1.25rem' }}>
          {error}
        </div>
      )}

      {success && (
        <div className="card" style={{ borderColor: '#d1fae5', backgroundColor: '#ecfdf5', color: '#10b981', marginBottom: '1.25rem', fontWeight: 600 }}>
          {success}
        </div>
      )}

      {/* MENÚ DE TABS */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <button className={`btn ${activeTab === 'estantes' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('estantes')}>
          <MapPin size={16} /> Estantes
        </button>
        <button className={`btn ${activeTab === 'secciones' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('secciones')}>
          <Plus size={16} /> Secciones
        </button>
        <button className={`btn ${activeTab === 'categorias' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('categorias')}>
          <Tags size={16} /> Categorías
        </button>
        <button className={`btn ${activeTab === 'modelos' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('modelos')}>
          <MonitorPlay size={16} /> Modelos compatibles
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* LADO IZQUIERDO: FORMULARIO */}
        <div>
          {/* FORM ESTANTES */}
          {activeTab === 'estantes' && (
            <div className="card">
              <div className="card-title">{estanteId ? 'Editar Estante' : 'Crear Estante'}</div>
              <form onSubmit={handleGuardarEstante}>
                <div className="form-group">
                  <label className="form-label">Nombre del Estante *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: Estante 5"
                    value={estanteNombre}
                    onChange={(e) => setEstanteNombre(e.target.value)}
                    required
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Ej: Estante de partes grandes de fusor..."
                    value={estanteDesc}
                    onChange={(e) => setEstanteDesc(e.target.value)}
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                {estanteId && (
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      id="estante-activo"
                      checked={estanteActivo}
                      onChange={(e) => setEstanteActivo(e.target.checked)}
                      disabled={user.rol !== 'Administrador'}
                    />
                    <label htmlFor="estante-activo" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>Activo</label>
                  </div>
                )}
                {user.rol === 'Administrador' ? (
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    <Save size={16} /> Guardar Estante
                  </button>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>Crear estantes requiere rol de Administrador.</span>
                )}
              </form>
            </div>
          )}

          {/* FORM SECCIONES */}
          {activeTab === 'secciones' && (
            <div className="card">
              <div className="card-title">{seccionId ? 'Editar Sección' : 'Crear Sección'}</div>
              <form onSubmit={handleGuardarSeccion}>
                <div className="form-group">
                  <label className="form-label">Estante contenedor *</label>
                  <select
                    className="form-control"
                    value={seccionEstanteId}
                    onChange={(e) => setSeccionEstanteId(e.target.value)}
                    required
                    disabled={user.rol !== 'Administrador'}
                  >
                    <option value="">Selecciona Estante</option>
                    {estantes.map(e => (
                      <option key={e.id} value={e.id}>{e.nombre}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Sección / Letra *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: A, B, Z..."
                    value={seccionNombre}
                    onChange={(e) => setSeccionNombre(e.target.value)}
                    required
                    maxLength="5"
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Fila superior, gaveta roja..."
                    value={seccionDesc}
                    onChange={(e) => setSeccionDesc(e.target.value)}
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                {seccionId && (
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      id="seccion-activo"
                      checked={seccionActivo}
                      onChange={(e) => setSeccionActivo(e.target.checked)}
                      disabled={user.rol !== 'Administrador'}
                    />
                    <label htmlFor="seccion-activo" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>Activa</label>
                  </div>
                )}
                {user.rol === 'Administrador' ? (
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    <Save size={16} /> Guardar Sección
                  </button>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>Crear secciones requiere rol de Administrador.</span>
                )}
              </form>
            </div>
          )}

          {/* FORM CATEGORÍAS */}
          {activeTab === 'categorias' && (
            <div className="card">
              <div className="card-title">{catId ? 'Editar Categoría' : 'Crear Categoría'}</div>
              <form onSubmit={handleGuardarCategoria}>
                <div className="form-group">
                  <label className="form-label">Nombre de Categoría *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: Placas lógicas"
                    value={catNombre}
                    onChange={(e) => setCatNombre(e.target.value)}
                    required
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Breve detalle de la categoría..."
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                {catId && (
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      id="cat-activo"
                      checked={catActivo}
                      onChange={(e) => setCatActivo(e.target.checked)}
                      disabled={user.rol !== 'Administrador'}
                    />
                    <label htmlFor="cat-activo" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>Activa</label>
                  </div>
                )}
                {user.rol === 'Administrador' ? (
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    <Save size={16} /> Guardar Categoría
                  </button>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>Crear categorías requiere rol de Administrador.</span>
                )}
              </form>
            </div>
          )}

          {/* FORM MODELOS */}
          {activeTab === 'modelos' && (
            <div className="card">
              <div className="card-title">{modId ? 'Editar Modelo compatible' : 'Crear Modelo compatible'}</div>
              <form onSubmit={handleGuardarModelo}>
                <div className="form-group">
                  <label className="form-label">Nombre del Modelo *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: iR ADV C5535i"
                    value={modModelo}
                    onChange={(e) => setModModelo(e.target.value)}
                    required
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fabricante / Marca *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: Canon"
                    value={modFabricante}
                    onChange={(e) => setModFabricante(e.target.value)}
                    required
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    placeholder="Ej: Fotocopiadora color A3"
                    value={modDesc}
                    onChange={(e) => setModDesc(e.target.value)}
                    disabled={user.rol !== 'Administrador'}
                  />
                </div>
                {user.rol === 'Administrador' ? (
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    <Save size={16} /> Guardar Modelo
                  </button>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>Crear modelos requiere rol de Administrador.</span>
                )}
              </form>
            </div>
          )}
        </div>

        {/* LADO DERECHO: GRILLA LISTADO */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Listado de Catálogo</div>
          <div className="table-container" style={{ maxHeight: '420px', overflowY: 'auto' }}>
            
            {/* TABLA ESTANTES */}
            {activeTab === 'estantes' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {estantes.map(est => (
                    <tr key={est.id}>
                      <td>{est.id}</td>
                      <td style={{ fontWeight: 'bold' }}>{est.nombre}</td>
                      <td>{est.descripcion || '-'}</td>
                      <td>
                        <span className={`badge badge-${est.activo ? 'available' : 'obsolete'}`}>
                          {est.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEditarEstante(est)}>
                          <Edit2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* TABLA SECCIONES */}
            {activeTab === 'secciones' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Estante</th>
                    <th>Sección</th>
                    <th>Descripción</th>
                    <th>Código Ubi</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {secciones.map(sec => (
                    <tr key={sec.id}>
                      <td><strong>{sec.estante_nombre || `Estante ${sec.estante_id}`}</strong></td>
                      <td style={{ fontWeight: 'bold' }}>Sección {sec.nombre}</td>
                      <td>{sec.descripcion || '-'}</td>
                      <td>
                        {/* Auto-generar código de ubicación visual */}
                        <span className="location-badge">E{sec.estante_nombre?.replace(/[^0-9]/g, '') || sec.estante_id}-{sec.nombre}</span>
                      </td>
                      <td>
                        <span className={`badge badge-${sec.activo ? 'available' : 'obsolete'}`}>
                          {sec.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEditarSeccion(sec)}>
                          <Edit2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* TABLA CATEGORÍAS */}
            {activeTab === 'categorias' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Categoría</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {categorias.map(c => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td style={{ fontWeight: 'bold' }}>{c.nombre}</td>
                      <td>{c.descripcion || '-'}</td>
                      <td>
                        <span className={`badge badge-${c.activo ? 'available' : 'obsolete'}`}>
                          {c.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEditarCategoria(c)}>
                          <Edit2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* TABLA MODELOS */}
            {activeTab === 'modelos' && (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Marca</th>
                    <th>Modelo</th>
                    <th>Descripción</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {modelos.map(m => (
                    <tr key={m.id}>
                      <td>{m.id}</td>
                      <td><strong>{m.fabricante}</strong></td>
                      <td style={{ fontWeight: 'bold' }}>{m.modelo}</td>
                      <td>{m.descripcion || '-'}</td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEditarModelo(m)}>
                          <Edit2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
