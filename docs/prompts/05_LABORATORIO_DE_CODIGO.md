# 05 — Laboratorio de código para practicar

Crea un espacio llamado **Laboratorio** asociado a los ejercicios de la plataforma.

## Primera versión (segura y sencilla)
- Mostrar el enunciado del ejercicio, ejemplos de entrada/salida, requisitos y pistas.
- Incluir un editor de texto de código con números de línea, resaltado de sintaxis, botón de copiar, limpiar con confirmación y guardar borrador.
- Permitir seleccionar lenguaje: Python o JavaScript inicialmente.
- Permitir cambiar tamaño de letra y tema claro/oscuro del editor.
- Guardar el borrador por ejercicio sin sobrescribir el texto del enunciado ni las notas personales.
- Incluir una sección “Mi razonamiento” para escribir el plan antes de codificar.
- Permitir descargar el código como archivo `.py` o `.js`.

Evalúa CodeMirror 6 como editor. Explica que está compuesto por módulos y que su integración puede requerir instalar paquetes y configurar un bundler. Antes de añadir dependencias o migrar a Vite, presenta la alternativa más simple y solicita aprobación.

## Seguridad de ejecución
En esta primera versión **no ejecutes código arbitrario dentro de la página principal**. No uses `eval`, `new Function` ni insertes el código del usuario en el DOM.

Si propongo ejecutar código:
1. Diseña una segunda etapa con aislamiento real, límites de tiempo/memoria, control de red y tratamiento de errores.
2. Compara ejecución local en un entorno separado, WebAssembly cuando corresponda y un servicio backend aislado.
3. Explica riesgos, costes y restricciones antes de implementar.
4. Nunca envíes secretos del servidor al navegador.

La herramienta debe ser útil aunque solo permita escribir, guardar, comparar y copiar código. Prueba que cada borrador persiste tras recargar y que se puede exportar.
