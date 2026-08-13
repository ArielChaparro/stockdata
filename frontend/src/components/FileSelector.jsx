import React, { useRef } from 'react';
import { Upload, FileSpreadsheet, FileText, CheckCircle2 } from 'lucide-react';

export default function FileSelector({ title, accept, file, onFileSelected, placeholder, icon: Icon }) {
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const selectedFile = e.dataTransfer.files[0];
    if (selectedFile) {
      onFileSelected(selectedFile);
    }
  };

  const handleChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      onFileSelected(selectedFile);
    }
  };

  return (
    <div className="upload-card no-print">
      <div className="upload-card-title">
        <Icon size={20} style={{ color: 'var(--primary-blue)' }} />
        {title}
      </div>
      <div 
        className={`drop-zone ${file ? 'active' : ''}`}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          accept={accept} 
          style={{ display: 'none' }} 
          onChange={handleChange}
        />
        {file ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
            <CheckCircle2 size={32} style={{ color: 'var(--color-located)', marginBottom: '0.25rem' }} />
            <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--primary-dark)' }}>{file.name}</p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {(file.size / 1024).toFixed(1)} KB - Haz click para cambiar
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
            <Upload size={32} style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>{placeholder}</p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Arrastra el archivo o haz click aquí</p>
          </div>
        )}
      </div>
    </div>
  );
}
