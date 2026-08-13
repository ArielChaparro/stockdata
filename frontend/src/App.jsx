import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, FileText, Printer, FileDown, Search, 
  MapPin, RefreshCw, Trash2, ListOrdered, CheckCircle2, AlertTriangle, AlertCircle, Plus, Upload
} from 'lucide-react';
import FileSelector from './components/FileSelector';
import * as XLSX from 'xlsx';

export default function App() {
  // Archivos cargados
  const [masterFile, setMasterFile] = useState(null);
  const [exitFile, setExitFile] = useState(null);

  // Datos procesados
  const [masterInventory, setMasterInventory] = useState([]);
  const [masterMap, setMasterMap] = useState({}); // Mapa código -> datos para búsqueda O(1)
  const [exitItems, setExitItems] = useState([]);  // Artículos de salida { codigo_parte, cantidad }

  // Entrada de Texto Alternativa para Salida
  const [rawText, setRawText] = useState('');
  const [showTextPaste, setShowTextPaste] = useState(false);

  // Buscador individual
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [shelfSections, setShelfSections] = useState([]); // Secciones disponibles para el estante consultado

  // Opciones de salida
  const [sortByPath, setSortByPath] = useState(true);

  // --- Helper para buscar columnas de forma inteligente ---
  const findValueByPattern = (row, patterns) => {
    const keys = Object.keys(row);
    const normalize = (str) => {
      return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Quitar acentos
        .replace(/[^a-z0-9]/g, "");     // Quitar caracteres especiales
    };
    
    for (const pattern of patterns) {
      const cleanPattern = normalize(pattern);
      const matchedKey = keys.find(k => normalize(k).includes(cleanPattern));
      if (matchedKey !== undefined) {
        return row[matchedKey] !== null && row[matchedKey] !== undefined ? row[matchedKey].toString().trim() : '';
      }
    }
    return '';
  };

  // --- 1. PROCESAR EXCEL MAESTRO ---
  const handleExcelMaster = (file) => {
    console.log('--- Iniciando Carga de Excel Maestro ---');
    console.log('Archivo:', file.name, 'Tamaño:', file.size, 'bytes');
    setMasterFile(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        console.log('1. FileReader leyó el archivo con éxito.');
        const data = new Uint8Array(e.target.result);
        console.log('2. Convertido a Uint8Array. Bytes:', data.length);
        
        // ESM / Vite resolution fallback for sheetjs
        const xlsxLib = XLSX.read ? XLSX : (XLSX.default || {});
        if (!xlsxLib.read || !xlsxLib.utils) {
          console.error('Error: La librería XLSX no expone sus métodos de lectura correctamente.', XLSX);
          alert('Error interno: No se pudo resolver el lector de Excel en el navegador.');
          setMasterFile(null);
          return;
        }

        const workbook = xlsxLib.read(data, { type: 'array' });
        console.log('3. Libro leído con XLSX. Hojas encontradas:', workbook.SheetNames);
        
        const sheetName = workbook.SheetNames[0];
        console.log('4. Usando primera hoja:', sheetName);
        
        const worksheet = workbook.Sheets[sheetName];
        
        // Obtener el contenido como una matriz de matrices (filas y celdas)
        const range = xlsxLib.utils.sheet_to_json(worksheet, { header: 1 });
        console.log('5. XLSX leído como matriz. Total filas crudas:', range.length);

        if (range.length === 0) {
          console.error('Error: El archivo Excel está vacío.');
          alert('El archivo Excel está vacío.');
          setMasterFile(null);
          return;
        }

        // Buscar cuál fila es la cabecera real escaneando palabras clave
        let headerRowIndex = -1;
        let headers = [];
        const headerKeywords = ['codigo', 'part number', 'pn', 'articulo', 'descripcion', 'ubicacion', 'estante'];

        for (let i = 0; i < range.length; i++) {
          const row = range[i];
          if (!row || !Array.isArray(row) || row.length === 0) continue;
          
          // Verificar si alguna celda en esta fila contiene palabras clave de cabecera
          const hasKeyword = row.some(cell => {
            if (cell === null || cell === undefined) return false;
            const cellStr = cell.toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return headerKeywords.some(kw => cellStr.includes(kw));
          });
          
          if (hasKeyword) {
            headerRowIndex = i;
            headers = row.map(h => h !== null && h !== undefined ? h.toString().trim() : '');
            break;
          }
        }

        if (headerRowIndex === -1) {
          const detectedHeaders = range[0] ? range[0].join(', ') : 'Ninguna';
          console.error('Error: No se encontró fila de cabeceras. Cabecera fila 1:', detectedHeaders);
          alert('No se pudo encontrar una fila de cabeceras en tu archivo Excel. Asegúrate de tener una columna llamada "Código" o "Descripción" en alguna fila.');
          setMasterFile(null);
          return;
        }

        console.log('Cabecera encontrada en fila índice:', headerRowIndex, 'Columnas:', headers);

        // Convertir el resto del rango a objetos usando las cabeceras encontradas
        const dataRows = range.slice(headerRowIndex + 1);
        const json = dataRows.map(row => {
          const obj = {};
          headers.forEach((h, colIdx) => {
            if (h) {
              obj[h] = row[colIdx] !== undefined ? row[colIdx] : '';
            }
          });
          return obj;
        });

        console.log('Ejemplo primera fila de datos cruda:', json[0]);

        // Patrones de columnas a buscar
        const codePatterns = ['codigo', 'codigo de parte', 'codigo parte', 'codigo_parte', 'part number', 'p/n', 'pn', 'referencia', 'articulo'];
        const namePatterns = ['nombre', 'repuesto', 'item', 'name', 'articulo', 'descripcion', 'description'];
        const shelfPatterns = ['estante', 'estanteria', 'shelf', 'modulo', 'est', 'ubicacion', 'location', 'posicion', 'ubi'];
        const sectionPatterns = ['seccion', 'section', 'nivel', 'level', 'altura', 'fila', 'sec'];
        const descPatterns = ['descripcion', 'observaciones', 'comentario', 'description', 'notes'];
        
        const inventory = json.map((row, idx) => {
          // Extraer valores
          const originalCode = findValueByPattern(row, codePatterns).toUpperCase();
          const code = originalCode.substring(0, 8);
          
          // Si no encuentra nombre directo, usar descripcion como nombre
          let name = findValueByPattern(row, ['nombre', 'repuesto', 'item', 'name', 'articulo']);
          if (!name) {
            name = findValueByPattern(row, ['descripcion', 'description', 'detalle']);
          }

          const estante = findValueByPattern(row, shelfPatterns);
          const seccion = findValueByPattern(row, sectionPatterns).toUpperCase();
          const desc = findValueByPattern(row, descPatterns);
          
          // Leer ubicacion directa de la columna 'Ubicación' si existe
          const rawUbicacion = findValueByPattern(row, ['ubicacion', 'location', 'posicion', 'ubi', 'codigo_ubicacion']);
          let codigo_ubicacion = rawUbicacion || '';

          // Si no hay ubicacion directa, pero hay estante y seccion, la generamos
          if (!codigo_ubicacion && estante && seccion) {
            const estanteNum = estante.replace(/[^0-9]/g, '') || estante.substring(0, 3).toUpperCase();
            codigo_ubicacion = `E${estanteNum}-${seccion}`;
          }

          // Fallback por defecto si no se definió ninguna ubicación
          if (!codigo_ubicacion) {
            codigo_ubicacion = 'S/U';
          }

          // Filtrar banners repetidos que se cuelan del Excel (ej: filas que dicen PALET 1 en todas sus celdas)
          // Si el código es igual a la ubicación o descripción, probablemente sea una fila de banner y la descartamos
          if (code === name || code === codigo_ubicacion) {
            return { codigo_parte: '' }; // será filtrado
          }

          return {
            id: idx,
            codigo_parte: code,
            nombre: name || 'Sin nombre',
            estante: estante || 'Sin estante',
            seccion: seccion || '',
            codigo_ubicacion: codigo_ubicacion,
            descripcion: desc
          };
        }).filter(item => item.codigo_parte && item.codigo_parte.length > 2); // Evitar celdas basura cortas

        console.log('6. Mapeo e inventario filtrado finalizado. Total repuestos válidos:', inventory.length);

        if (inventory.length === 0) {
          alert('No se pudieron procesar repuestos del Excel. Verifica el formato.');
          setMasterFile(null);
          return;
        }
        
        const map = {};
        inventory.forEach(item => {
          map[item.codigo_parte] = item;
        });
        
        setMasterInventory(inventory);
        setMasterMap(map);
        console.log('7. Carga de catálogo completada exitosamente.');
      } catch (err) {
        console.error('Error crítico al procesar Excel:', err);
        alert('Error al parsear el archivo Excel. Asegúrate de cargar un formato .xlsx o .xls válido.');
        setMasterFile(null);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // --- 2. PROCESAR PDF DE SALIDA ---
  const handlePDFExit = (file) => {
    const pdfjsLib = window['pdfjs-dist/build/pdf'];
    if (!pdfjsLib) {
      alert('El extractor automático de PDF no está disponible (puede deberse a que no hay conexión a Internet para cargar la librería o a un bloqueo de seguridad).\n\nPor favor, usa la pestaña "Copiado Manual" al lado del botón de PDF para pegar el texto de tu salida de repuestos.');
      return;
    }

    setExitFile(file);
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const buffer = e.target.result;
        // Configurar worker de Cloudflare
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        
        const loadingTask = pdfjsLib.getDocument({ data: buffer });
        const pdf = await loadingTask.promise;
        
        let text = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          
          // Reconstruir líneas ordenando ítems por coordenadas Y (línea) y X (de izquierda a derecha)
          const linesMap = {};
          content.items.forEach(item => {
            if (!item.str.trim()) return;
            const y = Math.round(item.transform[5]);
            // Tolerancia de 3px para agrupar en la misma línea horizontal
            let foundY = Object.keys(linesMap).find(existingY => Math.abs(existingY - y) <= 3);
            if (!foundY) {
              foundY = y;
              linesMap[foundY] = [];
            }
            linesMap[foundY].push(item);
          });
          
          // Ordenar líneas de arriba a abajo
          const sortedY = Object.keys(linesMap).sort((a, b) => b - a);
          sortedY.forEach(y => {
            // Ordenar palabras de izquierda a derecha en la línea
            const lineItems = linesMap[y].sort((a, b) => a.transform[4] - b.transform[4]);
            const lineStr = lineItems.map(item => item.str).join(' ');
            text += lineStr + '\n';
          });
        }
        
        console.log('Texto PDF reconstruido por líneas:\n', text);
        parseTextForCodes(text);
      } catch (err) {
        console.error(err);
        alert('Error al extraer texto del PDF. Si el archivo es un escaneo de imagen, por favor usa el cuadro de texto para copiar/pegar los códigos.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Helper para verificar si una palabra parece ser un código técnico
  const looksLikeCode = (token) => {
    if (token.length < 5 || token.length > 18) return false;
    
    // Debe tener al menos una letra y al menos un número (o coincidir exactamente en catálogo)
    const hasLetter = /[A-Z]/i.test(token);
    const hasDigit = /[0-9]/.test(token);
    
    const ignoreWords = [
      'CLIENTE', 'COMPROBANTE', 'PRECIO', 'CANTIDAD', 'TOTAL', 'SALDO', 'STOCK', 
      'FECHA', 'IMPRESION', 'SALIDA', 'REPUESTOS', 'DATASYSTEMS', 'CONSORCIO', 
      'DESCRIPCION', 'OBS', 'ARTICULO'
    ];
    
    if (ignoreWords.includes(token)) return false;
    
    return (hasLetter && hasDigit) || !!masterMap[token.substring(0, 8)];
  };

  // --- 3. PARSEAR TEXTO EN BUSCA DE CÓDIGOS ---
  const parseTextForCodes = (text) => {
    const freqs = {};
    const lines = text.split('\n');

    lines.forEach(line => {
      const cleanLine = line.trim();
      if (!cleanLine) return;

      const tokens = cleanLine.split(/[\s\t]+/);
      if (tokens.length < 2) return;

      // El código de artículo siempre es la primera palabra de la línea
      const firstToken = tokens[0].toUpperCase().replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, '');

      if (looksLikeCode(firstToken)) {
        // Encontrar cantidad: buscar las columnas numéricas de derecha a izquierda
        // Las últimas columnas numéricas suelen ser: Cantidad, Precio, Total, Saldo Stock
        let qty = 1;
        // Filtrar tokens de la línea que sean números válidos (enteros o decimales con punto)
        const numericTokens = tokens.filter(tok => /^[0-9.,]+$/.test(tok));
        
        if (numericTokens.length >= 4) {
          // La cantidad es el 4to número de derecha a izquierda (índice: total - 4)
          const qtyIdx = numericTokens.length - 4;
          qty = parseInt(numericTokens[qtyIdx].replace(/[^0-9]/g, '')) || 1;
        }

        const code8 = firstToken.substring(0, 8);
        freqs[code8] = qty;
        console.log(`Código extraído (8 chars): ${code8} | Cantidad: ${qty}`);
      }
    });

    const parsedItems = Object.keys(freqs).map(code => ({
      codigo_parte: code,
      cantidad: freqs[code]
    }));

    if (parsedItems.length === 0) {
      alert('No se detectaron códigos de repuesto. Si tu PDF es una imagen escaneada, usa la opción "Copiado Manual" para pegar el texto.');
    }
    
    setExitItems(parsedItems);
  };

  // Procesar entrada de copiado/pegado de texto
  const handleProcessText = (e) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    parseTextForCodes(rawText);
  };

  // --- 4. MOTOR DE CRUCE Y ORDENACIÓN ---
  const getProcessedResults = () => {
    const results = exitItems.map(item => {
      const info = masterMap[item.codigo_parte];
      return {
        codigo_parte: item.codigo_parte,
        cantidad: item.cantidad,
        nombre: info ? info.nombre : 'No encontrado en catálogo',
        estante: info ? info.estante : '',
        seccion: info ? info.seccion : '',
        codigo_ubicacion: info ? info.codigo_ubicacion : '',
        localizado: !!info
      };
    });

    if (sortByPath) {
      // Ordenar por recorrido físico: Estante, Sección, Código
      results.sort((a, b) => {
        if (!a.localizado && b.localizado) return 1;
        if (a.localizado && !b.localizado) return -1;
        if (!a.localizado && !b.localizado) return a.codigo_parte.localeCompare(b.codigo_parte);

        const compareEstante = a.estante.localeCompare(b.estante, undefined, { numeric: true, sensitivity: 'base' });
        if (compareEstante !== 0) return compareEstante;

        const compareSeccion = a.seccion.localeCompare(b.seccion);
        if (compareSeccion !== 0) return compareSeccion;

        return a.codigo_parte.localeCompare(b.codigo_parte);
      });
    }

    return results;
  };

  const processedResults = getProcessedResults();

  // --- 5. BUSCADOR INDIVIDUAL ---
  const handleSearchIndividual = (e) => {
    const val = e.target.value.trim().toUpperCase().substring(0, 8);
    setSearchQuery(e.target.value);
    
    if (!val) {
      setSearchResult(null);
      setShelfSections([]);
      return;
    }

    const matched = masterMap[val];
    if (matched) {
      setSearchResult(matched);
      // Buscar todas las secciones configuradas para este estante en el Excel
      const uniqueSecs = Array.from(new Set(
        masterInventory
          .filter(item => item.estante === matched.estante && item.seccion)
          .map(item => item.seccion)
      )).sort();
      
      setShelfSections(uniqueSecs.length > 0 ? uniqueSecs : ['A', 'B', 'C', 'D']); // fallback default
    } else {
      setSearchResult(null);
      setShelfSections([]);
    }
  };

  // Modificar cantidad directamente en la tabla
  const handleUpdateCantidad = (code, val) => {
    const cant = parseInt(val) || 0;
    setExitItems(exitItems.map(item => 
      item.codigo_parte === code ? { ...item, cantidad: cant } : item
    ));
  };

  // Eliminar repuesto de la lista de salida
  const handleRemoveItem = (code) => {
    setExitItems(exitItems.filter(item => item.codigo_parte !== code));
  };

  // Agregar repuesto manual a la lista de salida
  const [manualCode, setManualCode] = useState('');
  const [manualQty, setManualQty] = useState('1');
  const handleAddManualItem = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;

    const code = manualCode.trim().toUpperCase().substring(0, 8);
    const qty = parseInt(manualQty) || 1;

    // Verificar si ya existe en la lista de salida
    const exists = exitItems.find(item => item.codigo_parte === code);
    if (exists) {
      setExitItems(exitItems.map(item => 
        item.codigo_parte === code ? { ...item, cantidad: item.cantidad + qty } : item
      ));
    } else {
      setExitItems([...exitItems, { codigo_parte: code, cantidad: qty }]);
    }

    setManualCode('');
    setManualQty('1');
  };

  // Exportar Hoja de Ruta resultante a CSV
  const handleExportCSV = () => {
    if (processedResults.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Código de parte,Repuesto,Cantidad,Estante,Sección,Código Ubicación,Localizado\r\n";
    
    processedResults.forEach(r => {
      csvContent += [
        `"${r.codigo_parte}"`,
        `"${r.nombre}"`,
        r.cantidad,
        `"${r.estante}"`,
        `"${r.seccion}"`,
        `"${r.codigo_ubicacion}"`,
        r.localizado ? "SÍ" : "NO"
      ].join(",") + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `hoja_ruta_deposito_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLimpiarTodo = () => {
    setExitFile(null);
    setExitItems([]);
    setRawText('');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="container">
      {/* 1. Cabecera (Se muestra en pantalla e impresión adaptada) */}
      <header>
        <div className="logo-container" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="no-print" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#f97316', letterSpacing: '0.03em', fontFamily: "'Outfit', sans-serif" }}>DATASYSTEMS</span>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary-dark)', fontFamily: "'Outfit', sans-serif" }}>Gestión de Bodega</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.1rem' }}>Control Interno</span>
          </div>
          <div className="no-print" style={{ borderLeft: '2px solid var(--border-color)', paddingLeft: '1.25rem', marginLeft: '0.25rem', height: '48px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 style={{ fontSize: '1.2rem', color: 'var(--primary-dark)', fontWeight: 800, fontFamily: "'Outfit', sans-serif", letterSpacing: '-0.02em', margin: 0 }}>
              MÓDULO: DEPÓSITO
            </h1>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.06em', margin: 0 }}>
              Localizador y Enrutador de Repuestos
            </p>
          </div>
        </div>
        <div className="no-print">
          {masterInventory.length > 0 && (
            <span className="badge badge-success" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
              Catálogo: {masterInventory.length} Repuestos cargados
            </span>
          )}
        </div>
      </header>

      {/* ENCABEZADO DE IMPRESIÓN (Sólo visible al imprimir A4) */}
      <div className="print-only print-title-block">
        <h1 style={{ margin: '0 0 0.15rem 0', fontSize: '18pt', fontFamily: "'Outfit', sans-serif", fontWeight: 900, color: '#0b2545', letterSpacing: '0.03em' }}>DATASYSTEMS</h1>
        <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '11pt', fontFamily: "'Outfit', sans-serif", fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>DEPÓSITO - HOJA DE RUTA DE REPUESTOS</h2>
        <p style={{ margin: 0, fontSize: '8.5pt', color: '#64748b' }}>Fecha de picking: {new Date().toLocaleDateString()} | Horario: {new Date().toLocaleTimeString().slice(0, 5)}</p>
      </div>

      {/* 2. Paneles de Carga (Ocultos en impresión) */}
      <div className="upload-grid no-print">
        {/* Panel Maestro Excel */}
        <FileSelector 
          title="1. Inventario Maestro (.xlsx)"
          accept=".xlsx, .xls"
          file={masterFile}
          onFileSelected={handleExcelMaster}
          placeholder="Selecciona el inventario maestro"
          icon={FileSpreadsheet}
        />

        {/* Panel PDF o Texto de Salida */}
        <div className="upload-card">
          <div className="upload-card-title">
            <FileText size={20} style={{ color: 'var(--primary-blue)' }} />
            2. Lista de Salida (.pdf / .xlsx / Texto)
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <button 
              type="button" 
              className={`btn btn-sm ${!showTextPaste ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowTextPaste(false)}
              style={{ flex: 1 }}
            >
              Cargar PDF
            </button>
            <button 
              type="button" 
              className={`btn btn-sm ${showTextPaste ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowTextPaste(true)}
              style={{ flex: 1 }}
            >
              Copiado Manual
            </button>
          </div>

          {!showTextPaste ? (
            <div 
              className={`drop-zone ${exitFile ? 'active' : ''}`}
              onClick={() => document.getElementById('pdf-file-input').click()}
            >
              <input 
                id="pdf-file-input"
                type="file" 
                accept=".pdf" 
                style={{ display: 'none' }} 
                onChange={(e) => e.target.files[0] && handlePDFExit(e.target.files[0])}
              />
              {exitFile ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <CheckCircle2 size={32} style={{ color: 'var(--color-located)', marginBottom: '0.25rem' }} />
                  <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>{exitFile.name}</p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Haz click para cambiar</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Upload size={32} style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
                  <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Sube el PDF de salida</p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Extrae códigos automáticamente</p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleProcessText}>
              <textarea
                className="form-control"
                rows="3"
                placeholder="Pega aquí el listado o mensaje (Ej: FM2-HHHE-000 2 unidades, ITB...)"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                style={{ resize: 'none', marginBottom: '0.5rem', fontSize: '0.8rem' }}
              />
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: '100%' }} disabled={!rawText.trim()}>
                Procesar Códigos Pegados
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 3. Buscador Individual Rápido (Oculto en Impresión) */}
      {masterInventory.length > 0 && (
        <div className="search-card no-print">
          <h3 className="upload-card-title">
            <Search size={18} />
            Buscador rápido individual
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Escribe el código de parte exacto:</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej: FM2-HHHE-000"
                value={searchQuery}
                onChange={handleSearchIndividual}
              />
              {searchQuery && !searchResult && (
                <p style={{ fontSize: '0.75rem', color: 'var(--color-missing)', marginTop: '0.25rem', display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                  <AlertCircle size={12} /> No se encuentra en el catálogo cargado.
                </p>
              )}
            </div>

            {searchResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ backgroundColor: 'rgba(37,99,235,0.04)', borderLeft: '4px solid var(--primary-blue)', padding: '0.5rem 0.75rem', borderRadius: '4px' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>REPUESTO ENCONTRADO</span>
                  <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>{searchResult.nombre}</div>
                  <div style={{ fontSize: '0.85rem' }}>Ubicación: <span className="location-tag">{searchResult.codigo_ubicacion}</span></div>
                </div>

                {/* Mapa visual del Estante */}
                <div className="shelf-container">
                  <div className="shelf-title">📍 ESTANTE: {searchResult.estante}</div>
                  <div className="shelf-grid">
                    {shelfSections.map(secName => {
                      const isActive = secName === searchResult.seccion;
                      return (
                        <div key={secName} className={`shelf-box ${isActive ? 'active' : ''}`}>
                          <span>{secName}</span>
                          {isActive && <div className="dot" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Tabla de Salida / Hoja de Ruta */}
      {masterInventory.length > 0 && exitItems.length > 0 && (
        <div className="table-card">
          <div className="table-header no-print">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontWeight: 700, color: 'var(--primary-dark)' }}>
                Hoja de Ruta Resultante ({processedResults.length} repuestos)
              </span>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', cursor: 'pointer', userSelect: 'none' }}>
                <input 
                  type="checkbox" 
                  checked={sortByPath} 
                  onChange={(e) => setSortByPath(e.target.checked)} 
                  style={{ width: '15px', height: '15px' }}
                />
                <ListOrdered size={14} /> Ordenar por Ruta de Recolección (Eficiente)
              </label>
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <FileDown size={14} /> Exportar CSV
              </button>
              <button className="btn btn-primary btn-sm" onClick={handlePrint}>
                <Printer size={14} /> Imprimir Hoja de Ruta (A4)
              </button>
              <button className="btn btn-secondary btn-sm" style={{ color: 'var(--color-missing)' }} onClick={handleLimpiarTodo}>
                <Trash2 size={14} /> Limpiar Lista
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th style={{ width: '50px' }} className="no-print">#</th>
                  <th>Código de Parte</th>
                  <th>Descripción / Repuesto</th>
                  <th style={{ width: '120px' }}>Cant. Solicitada</th>
                  <th>Estante</th>
                  <th>Sección</th>
                  <th>Ubicación Física</th>
                  <th>Estado</th>
                  <th className="no-print" style={{ width: '60px' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {processedResults.map((row, index) => (
                  <tr key={row.codigo_parte} style={!row.localizado ? { backgroundColor: 'rgba(239, 68, 68, 0.02)' } : {}}>
                    <td className="no-print" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{index + 1}</td>
                    <td style={{ fontWeight: 'bold' }}>{row.codigo_parte}</td>
                    <td>{row.nombre}</td>
                    <td>
                      {/* Permitir modificar cantidad directo en la tabla */}
                      <input
                        type="number"
                        className="form-control no-print"
                        value={row.cantidad}
                        onChange={(e) => handleUpdateCantidad(row.codigo_parte, e.target.value)}
                        min="1"
                        style={{ width: '70px', padding: '0.25rem', textAlign: 'center' }}
                      />
                      <span className="print-only" style={{ fontWeight: 600 }}>{row.cantidad}</span>
                    </td>
                    <td>{row.estante || '-'}</td>
                    <td>{row.seccion ? `Sección ${row.seccion}` : '-'}</td>
                    <td>
                      {row.codigo_ubicacion ? (
                        <span className="location-tag">{row.codigo_ubicacion}</span>
                      ) : (
                        <span style={{ color: 'var(--color-missing)', fontStyle: 'italic', fontSize: '0.85rem' }}>No asignada</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${row.localizado ? 'success' : 'danger'}`}>
                        {row.localizado ? 'Localizado' : 'Sin Ubicación'}
                      </span>
                    </td>
                    <td className="no-print">
                      <button 
                        className="btn btn-secondary btn-sm" 
                        style={{ padding: '4px', borderColor: 'transparent', color: 'var(--color-missing)' }}
                        onClick={() => handleRemoveItem(row.codigo_parte)}
                        title="Eliminar de la lista"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Cargar repuestos manuales uno a uno (Oculto en Impresión) */}
      {masterInventory.length > 0 && (
        <div className="card no-print" style={{ padding: '1.25rem' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Plus size={16} /> Agregar repuesto individual a la recolección
          </h4>
          <form onSubmit={handleAddManualItem} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Código de repuesto:</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej: FM2-HHHE-000"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
            </div>
            <div style={{ width: '100px' }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Cantidad:</label>
              <input
                type="number"
                className="form-control"
                value={manualQty}
                onChange={(e) => setManualQty(e.target.value)}
                min="1"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ height: '38px' }} disabled={!manualCode.trim()}>
              Agregar
            </button>
          </form>
        </div>
      )}

      {/* 6. Mensaje de bienvenida inicial (Si no hay catálogo cargado) */}
      {masterInventory.length === 0 && (
        <div className="card" style={{ padding: '3rem 2rem', textAlign: 'center', border: '1px dashed var(--border-color)', backgroundColor: 'white' }}>
          <AlertCircle size={48} style={{ color: 'var(--primary-blue)', marginBottom: '1rem' }} />
          <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.5rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '0.5rem' }}>
            Bienvenido al Localizador de Repuestos
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem', fontSize: '0.9rem' }}>
            Para comenzar, primero arrastra y carga tu **archivo Excel de inventario maestro** en el panel izquierdo superior. Este catálogo servirá para asociar los códigos con sus estantes correspondientes.
          </p>
        </div>
      )}

      {/* 7. Mensaje si hay catálogo pero no lista de picking */}
      {masterInventory.length > 0 && exitItems.length === 0 && (
        <div className="card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center', border: '1px dashed var(--border-color)', backgroundColor: 'white' }}>
          <CheckCircle2 size={36} style={{ color: 'var(--color-located)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.2rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '0.5rem' }}>
            ¡Inventario Maestro Cargado Exitosamente!
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '500px', margin: '0 auto', fontSize: '0.85rem' }}>
            Ahora puedes **cargar el PDF con la lista de salida de repuestos** en el panel derecho superior, o alternativamente copiar y pegar los códigos para generar la Hoja de Ruta del depósito.
          </p>
        </div>
      )}

    </div>
  );
}
