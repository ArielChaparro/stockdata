# Sistema de Ubicación de Repuestos - Depósito Datasystems

Este sistema web interno y offline ayuda a los técnicos de **Datasystems** a encontrar la ubicación física exacta de los repuestos en el depósito a partir de una planilla de salida de materiales (PDF o texto).

Funciona **completamente en el navegador (client-side)**: no requiere bases de datos (PostgreSQL), servidores locales, logins ni configuraciones complejas.

---

## Flujo de Trabajo Rápido

1.  **Carga del Catálogo de Depósito**: Arrastra el archivo Excel maestro de inventario. Este archivo debe contener la correspondencia de códigos con sus respectivos estantes y secciones.
2.  **Carga de Salida**: Sube la planilla en PDF con la salida de repuestos, o pega el texto directamente. El sistema escaneará el documento e identificará los códigos de parte.
3.  **Hoja de Ruta Optimizada**: El sistema genera una planilla unificada y la ordena automáticamente según un **recorrido físico eficiente** (Estante -> Sección -> Código).
4.  **Impresión**: Imprime o descarga el documento resultante en formato A4 limpio de navegación.

---

## Estructura del Proyecto

*   `frontend/`: Proyecto en React + Vite + Vanilla CSS. Contiene toda la lógica de cruce e impresión.
*   `database/`: (Opcional) Guarda esquemas e inicializaciones previos para respaldo.

---

## Cómo Ejecutar el Sistema en tu Computadora

1.  Abre una terminal o consola de comandos.
2.  Entra a la carpeta del frontend:
    ```bash
    cd frontend
    ```
3.  Instala las librerías necesarias ejecutando:
    ```bash
    npm install
    # o si tienes políticas de scripts bloqueadas en Windows PowerShell:
    npm.cmd install
    ```
4.  Inicia el servidor local de desarrollo:
    ```bash
    npm run dev
    # o en Windows:
    npm.cmd run dev
    ```
5.  Abre en tu navegador la dirección que se muestre en consola (habitualmente `http://localhost:5173`).

---

## Plantillas de Archivos Compatibles

### 1. Excel del Inventario Maestro (Catálogo de Ubicaciones)
El Excel maestro que subes al sistema debe tener al menos estas columnas (las cabeceras pueden variar ligeramente, el sistema las busca de forma inteligente):
*   `Código de parte` (Ej: `FM2-HHHE-000`)
*   `Nombre` (Ej: `Fusor`)
*   `Estante` (Ej: `Estante 1`)
*   `Sección` (Ej: `A`)
*   `Descripción` (Ej: `Unidad fusora Canon`) - *Opcional*

### 2. PDF / Texto de Salida
Puedes subir cualquier PDF generado digitalmente que contenga los códigos de repuestos (ej: `FM2-HHHE-000`, `JC96-06292A`). 
*   **Capa de texto**: El PDF debe contener texto seleccionable. Si es una foto escaneada sin texto, utiliza la opción **Copiado Manual** para pegar directamente los códigos del mensaje o correo electrónico.
