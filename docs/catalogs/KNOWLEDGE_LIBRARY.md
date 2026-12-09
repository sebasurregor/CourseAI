# Biblioteca privada opcional

Las lecturas, ejemplos y retos de la academia están incluidos en la aplicación. La colección personal añade búsqueda por páginas y contexto bibliográfico al Tutor local.

La aplicación abre `LIBRARY_DB` o el índice predeterminado de RoadCode en el directorio de datos del usuario. Con el servidor detenido, se puede reutilizar una copia SQLite consistente y verificada. Para comprobar las citas de esa instalación, ejecuta `node tools/verify-references.mjs`.

El indexador toma la carpeta de libros de `LIBRARY_SOURCE` o de `--source`. El inventario de metadatos es opcional. Puede indicarse con `--inventory` o `LIBRARY_INVENTORY`. Por defecto busca `knowledge_inventory.json` junto al índice privado. El formato es un objeto con una lista `registros` que relaciona la huella SHA-256 del ejemplar con sus datos bibliográficos. Si falta el inventario predeterminado, usa los metadatos de los libros. Guarda ambos archivos fuera del repositorio y de toda carpeta servida.

`npm run library:index -- --limit 1` permite una comprobación parcial. En una ejecución completa el indexador reconcilia el catálogo con las carpetas de origen. Verifica esas carpetas antes de ejecutarla. El estado de la migración del inventario histórico figura en el [handoff](../PROJECT_HANDOFF.md).
