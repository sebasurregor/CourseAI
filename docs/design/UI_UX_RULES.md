# Reglas de interfaz y movimiento

Aplica estas reglas al diseñar, implementar y revisar las interfaces del proyecto. Los comportamientos de contraseña, tema, arrastre y carrusel se aplican cuando exista ese tipo de control.

## Usabilidad

1. **Acción principal.** Mantén el botón principal en una posición predecible a través de las pantallas y los pasos de un flujo.
2. **Etiquetas.** Coloca un `<label>` explícito encima de cada campo. Un ejemplo dentro del campo puede complementar la etiqueta.
3. **Errores.** Indica la acción que corrige el problema. Por ejemplo, «Introduce una dirección de correo válida».
4. **Posición de lectura.** Al regresar de un detalle, restaura la posición de desplazamiento exacta que tenía la vista de origen.
5. **Progreso.** En un flujo por pasos, indica el paso actual y el total con texto o un indicador accesible.
6. **Selección.** Combina dos señales perceptibles, como una marca y un borde diferenciado. El estado debe entenderse también sin distinguir colores.
7. **Acciones destructivas.** Separa visualmente y mediante espacio acciones como borrar o descartar de las de guardar y continuar.
8. **Estados vacíos.** Explica cómo empezar o proporciona un botón que lleve al siguiente paso.
9. **Controles deshabilitados.** Muestra el motivo y qué puede hacer la persona para habilitarlos.
10. **Lectura.** Mantén las descripciones y el texto continuo en torno a 50–75 caracteres por línea. Usa `max-width: 65ch` como referencia.

## Movimiento

11. **Entradas.** Inicia con escala 0,97 y opacidad 0 y termina a tamaño completo. Evita las entradas desde escala 0.
12. **Pulsación.** Aplica `scale: .97` en `:active` y una transición de escala de 150 ms con `ease-out`.
13. **Contraseña incorrecta.** Acompaña el estado rojo y el mensaje de corrección con una sacudida horizontal de 360 ms. La secuencia de `translateX` en píxeles es 0, −10, 10, −6, 6, −3, 0.
14. **Pasos.** Desliza el paso entrante desde la dirección del avance o retroceso. El desplazamiento debe permitir reconocer la dirección.
15. **Acordeones.** Declara `:root { interpolate-size: allow-keywords; }` para animar hasta altura automática. Conserva la apertura nativa en navegadores sin interpolación.
16. **Desplazamiento animado.** Usa `transform` para mover elementos. Mantén fijas las propiedades de posición `top` y `left` durante el movimiento.
17. **Cambio de tema.** Mientras cambia el tema, aplica `.theme-switching * { transition: none !important; }` para cambiar los colores a la vez.
18. **Ayudas emergentes.** Retrasa solo la primera ayuda. Mientras haya una abierta, muestra las siguientes inmediatamente.
19. **Arrastre.** Al soltar, transfiere la velocidad de salida a un resorte. Una referencia es un resorte de 0,5 s, con rebote 0 y la velocidad medida del gesto.
20. **Carruseles.** Al sobrepasar un extremo, aumenta la resistencia progresivamente con la distancia y devuelve el contenido mediante un resorte al soltarlo.

## Comprobación antes de la entrega

- Comprueba la etiqueta superior de cada campo incluso después de introducir datos.
- Comprueba la separación de acciones destructivas, las indicaciones de estados vacíos y los motivos de deshabilitación.
- Comprueba las escalas de entrada, las propiedades de desplazamiento y la supresión de transiciones al cambiar de tema.
- Recorre el flujo con teclado, en móvil y con movimiento reducido. La información de selección, progreso y error debe seguir siendo perceptible con las animaciones desactivadas.
