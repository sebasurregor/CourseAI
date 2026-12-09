---
name: local-llm-performance
description: Optimiza la inferencia local (Ollama) del Tutor IA y del AI Reviewer de Mi Roadmap con evidencia medida. Úsala al diagnosticar latencia, GPU/VRAM, cuantización, caché KV, contexto, streaming o concurrencia, al comparar modelos o al integrar un proveedor de IA en la academia.
---

# Local LLM Performance

## Principios
- Mide antes de cambiar. Cambia una sola variable por experimento y repite cada configuración (mediana y p95, indicando n).
- No extrapoles benchmarks de otras GPU: mide en el equipo real.
- Velocidad y calidad se evalúan juntas. Una configuración más rápida que empeora la retroalimentación no gana.
- No descargues modelos, no cambies controladores ni variables de entorno del sistema y no expongas Ollama a internet sin autorización del usuario.
- La IA complementa las pruebas automáticas: nunca inventes calificaciones ni muestres JSON incompleto o razonamiento interno al estudiante.
- No envíes libros completos al modelo: la biblioteca aporta como máximo fragmentos breves y pertinentes.

## 1. Diagnóstico del entorno
```powershell
nvidia-smi --query-gpu=name,memory.total,memory.used,utilization.gpu,driver_version --format=csv
ollama --version
ollama list
ollama ps
ollama show <modelo>
```
- `ollama ps`: PROCESSOR debe ser `100% GPU`. Un reparto CPU/GPU indica que el modelo o el contexto no caben en VRAM. CONTEXT muestra el contexto cargado y UNTIL, cuándo se descarga.
- `ollama show`: parámetros, cuantización de pesos, contexto máximo y capacidades (por ejemplo, `thinking`).
- Registros del servidor en Windows: `%LOCALAPPDATA%\Ollama\server.log`.
- Un modelo cargado al 100 % en GPU no implica utilización máxima de la GPU: compruébala con `nvidia-smi` durante la generación.

## 2. Descomposición de la latencia
Las respuestas de `/api/chat` y `/api/generate` incluyen (en nanosegundos): `total_duration`, `load_duration`, `prompt_eval_duration` y `eval_duration`, y los recuentos `prompt_eval_count` y `eval_count`.
- **Carga**: `load_duration` alto = modelo frío. Se evita con `keep_alive` y precarga.
- **Prompt**: `prompt_eval_duration` crece con los tokens de entrada (código, contexto, biblioteca, historial).
- **Generación**: `eval_count / (eval_duration / 1e9)` = tokens/s. La latencia total crece con la longitud de la salida.
- **Aplicación**: tiempo de pared menos `total_duration` = recuperación bibliográfica, backend, validación JSON y red.
- **Primer texto visible**: mídelo en el cliente o en el backend al recibir el primer fragmento. Sin streaming coincide con la latencia total.

## 3. Palancas y cómo probarlas
| Palanca | Dónde | Notas |
| --- | --- | --- |
| `keep_alive` | petición o `OLLAMA_KEEP_ALIVE` | Por defecto, 5 min. Acepta `"30m"`, segundos o `0` para descargar. Precarga: petición solo con `model`. |
| `num_ctx` | `options` o `OLLAMA_CONTEXT_LENGTH` | Por defecto, 4096 con menos de 24 GiB de VRAM. Más contexto = más memoria KV. Comprueba empíricamente si cambiarlo entre peticiones recarga el modelo (`load_duration`). |
| `num_predict` | `options` | Limita la salida por tarea. Verifica que no corte JSON estructurado. |
| `think` | petición | Solo en modelos con la capacidad `thinking`. |
| `format` | petición | Esquema JSON para salidas estructuradas. Combínalo con streaming y valida solo la respuesta completa. |
| Flash Attention | `OLLAMA_FLASH_ATTENTION` | Automática cuando el hardware la admite; 1 la fuerza y 0 la desactiva. |
| Caché KV | `OLLAMA_KV_CACHE_TYPE` | `f16` (por defecto), `q8_0` (~½ memoria, pérdida mínima), `q4_0` (~¼, pérdida apreciable con contextos largos). Requiere Flash Attention. Es global y distinta de la cuantización de los pesos. |
| Concurrencia | `OLLAMA_NUM_PARALLEL`, `OLLAMA_MAX_QUEUE` | El paralelismo multiplica la memoria de contexto. Una cola llena devuelve 503. |

Para probar variables del servidor sin tocar la configuración del usuario, arranca una instancia temporal en otro puerto, con el mismo almacén de modelos, después de liberar la VRAM de la principal (`ollama stop <modelo>`):
```powershell
$env:OLLAMA_HOST='127.0.0.1:11500'; $env:OLLAMA_KV_CACHE_TYPE='q8_0'; ollama serve
```

## 4. Benchmark del proyecto
- Casos sintéticos y resultados de referencia: `tools/ai-bench/cases.mjs`.
- Ejecución: `npm run ai:bench -- --help`. Guarda resultados en `.local/ai-bench/` (ignorado por Git).
- Calidad: veredicto correcto/incorrecto acorde a las pruebas, conceptos obligatorios mencionados, sin solución completa, JSON válido y sin afirmaciones contradictorias con los resultados objetivos.
- Informa mediana y p95 con n, en frío y precargado, más VRAM máxima (`nvidia-smi`).

### Hallazgos medidos (RTX 4060 Laptop 8 GB, qwen2.5-coder:7b Q4_K_M, Ollama 0.40)
- `num_ctx` no cambia la velocidad con prompts de 500–1300 tokens, solo la VRAM; cambiarlo entre peticiones **recarga el modelo**. Toda petición, incluida la precarga, debe usar el mismo `num_ctx`.
- Flash Attention automática es la mejor opción. KV `q8_0` no acelera; KV `q4_0` rompe las salidas JSON (generación sin fin): descartado.
- `OLLAMA_NUM_PARALLEL=2` reduce la mediana con 4 consultas simultáneas de 6,9 s a 4,4 s por ~300 MiB más. Con 4 huecos la generación cae a ~29 tok/s por consulta: peor.
- La carga en frío cuesta 4–6 s: `keep_alive` largo y precarga al entrar al Laboratorio o al Tutor.
- En portátil la GPU llega a ~87 °C y reduce frecuencia: repite las mediciones dudosas antes de concluir.
- Comprueba la interfaz real además del benchmark: el modelo copia ejemplos del prompt y guías privadas literalmente. No pongas ejemplos con contenido en las instrucciones.

## 5. Integración en la academia
- Capa de proveedores (`server/ai/`): Ollama es un proveedor más; uno remoto se añade sin cambiar el Tutor ni el Reviewer. Detalle y resultados en `docs/IA_RENDIMIENTO.md`.
- Perfiles FAST (pistas, dudas, errores simples), BALANCED (revisión del Laboratorio) y DEEP (proyectos y revisiones extensas). Comparten modelo y cambian presupuesto de contexto y salida.
- Streaming de texto; las calificaciones solo se publican tras validar la respuesta completa.
- Caché por usuario, ejercicio, código, resultados, rúbrica, modelo, perfil y versión del prompt.
- Cancelación cuando el estudiante cierra o repite la petición; peticiones idénticas en curso se unifican.
- Límites por usuario y cola acotada con respuesta clara de saturación.
- Ollama solo escucha en 127.0.0.1.

## Fuentes
- Preguntas frecuentes de Ollama: https://docs.ollama.com/faq
- API de generación: https://docs.ollama.com/api/generate
- Longitud de contexto: https://docs.ollama.com/context-length
- Ollama en Windows: https://docs.ollama.com/windows
- Guía de terceros (Linux, GPU de 12 GB; solo orientativa): https://masteraikit.com/guides/troubleshooting/why-is-ollama-slow/
