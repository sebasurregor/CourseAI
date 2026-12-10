# Summit Motion

Summit Motion extiende Soft Light mediante `assets/css/motion.css` y `assets/js/motion.js`. Adoptamos la respuesta breve a una acción, la continuidad del foco y la opción de reducir movimiento. [Apple HIG · Motion](https://developer.apple.com/design/human-interface-guidelines/motion) · [Apple HIG · Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)

| Token | Uso |
| --- | --- |
| 140 ms, escala 0,97 | Compresión de botones y acciones al pulsar |
| 220 ms, desplazamiento de 12 px | Pasos del lector, perfil y evaluación |
| 300 ms | Revelación de resultados y tramos del mapa |
| Curva elástica suave | Recuperación de pulsaciones y elevación de tarjetas de 3 px |
| Dos niveles de sombra | Superficies de lectura y tarjetas interactivas |
| Anillo de 3 px | Foco visible, con variante clara en superficies oscuras |

Los controles nativos conservan sus estados de teclado. La selección combina subrayado, anillo o texto con color. Al señalar una estación se eleva su icono interior y se conservan las coordenadas de la ruta. El tramo realzado registra visitas. La comprensión y la práctica tienen indicadores propios.

El modo automático respeta la preferencia del sistema y usa fundidos breves cuando solicita reducción. Siempre activa desplazamientos suaves y el ambiente de Inicio. Desactivadas elimina animaciones y rotación. Los cambios de preferencia y la pestaña oculta cancelan las transiciones activas. El ambiente de Inicio se pausa fuera de la vista.

El editor conserva su posición al escribir y ejecutar. La evaluación anima la entrada del panel y del resultado completo. El streaming del Tutor sigue el ritmo de llegada de mensajes. Los estados de espera muestran el progreso real del ejecutor.

La geometría y el teclado se comprueban con `tests/worlds_browser.py`. `tests/multilanguage_browser.py` mide intervalos de fotograma durante una transición móvil y recorre los ejecutores y el modo reducido. La muestra registró 24 intervalos con mediana de 4,2 ms y máximo de 4,3 ms a 390 px. La velocidad depende del navegador, el dispositivo y la carga. La sesión no incluyó medición simultánea con Ollama ni comprobaciones en dispositivos físicos.
