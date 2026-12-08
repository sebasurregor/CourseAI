# Biblioteca local · Inventario 04B

[inventario bibliográfico](knowledge_inventory.json) · 174 archivos (162 PDF y 12 EPUB), 162 documentos distintos por SHA-256. El fondo incluye libros, guías y materiales breves. Un título puede tener más de una edición o digitalización. Los 22 README y los archivos auxiliares quedaron fuera del recuento.

El inventario se obtuvo en modo de lectura. Para EPUB se consultó el manifiesto OPF. Para PDF se usaron los metadatos y, en casos ambiguos, portadas o nombres de archivo. Cada ficha indica la procedencia del título y del autor. Los temas proceden de las carpetas. Una edición o idioma desconocidos quedan como `null`. Se conservaron los datos bibliográficos y las huellas, sin fragmentos ni archivos originales.

## Propuesta de consulta con SQLite FTS5

1. Crear una base privada **fuera de la carpeta servida por HTTP y del repositorio**. Una tabla `documento` usaría la huella como clave y guardaría los metadatos. Otra tabla `ejemplar` relacionaría cada documento con sus rutas locales.
2. Construir primero un índice FTS5 de título, autor y temas, con tokenización Unicode. Una consulta parametrizada usaría `MATCH` y `bm25()`, un filtro opcional de idioma y un máximo inicial de cinco resultados. La interfaz mostraría las ediciones por separado.
3. Con autorización posterior y según los derechos de cada fuente, indexar secciones localmente por huella y página física de PDF o sección EPUB. Abrir solo la sección seleccionada. Para una respuesta educativa, redactar un ejemplo propio y citar obra y localizador comprobado. Una fuente escaneada queda en modo bibliográfico hasta verificar su OCR.
4. Reindexar únicamente archivos nuevos o modificados. Mantener los índices, las páginas extraídas y cualquier copia de lectura en el dispositivo. La entrega 04B incluye exclusivamente el inventario y esta propuesta.
