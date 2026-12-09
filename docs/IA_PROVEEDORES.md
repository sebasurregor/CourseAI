# Proveedores de IA remota (investigación, sin activar)

Consultado el 2026-12-08 en la documentación oficial de cada proveedor. Ningún proveedor, credencial ni facturación está activado. Ollama sigue siendo el proveedor local por defecto.

## Qué se necesita

- Que funcione sin instalar Ollama, con respuestas en streaming y JSON validable para el revisor.
- Condiciones de uso compatibles con estudiantes que pueden ser menores y con fines educativos.
- Que no entrene con el código del estudiante y conserve los datos el menor tiempo posible.
- Coste cero o muy bajo. La API se contrata y se factura en la consola de desarrolladores de cada proveedor. Ninguna de las páginas revisadas la incluye en una suscripción de chat.

Medida de referencia (benchmark local): una revisión usa unos 840 tokens de entrada y 350 de salida; una pista, unos 840 y 70.

## Comparación

| Proveedor | Gratis | Precio fuera de la cuota | Datos | Edad y menores | Streaming / JSON |
| --- | --- | --- | --- | --- | --- |
| **Groq** | Plan gratuito. La tabla de límites muestra 30 RPM, 1.000 RPD, 8.000 TPM y 200.000 TPD en `gpt-oss-20b`. El texto y la página de modelos no coinciden, así que hay que confirmarlo en la consola. | `gpt-oss-20b`: 0,17 / 0,36 USD por millón de tokens (1.000 tok/s). `gpt-oss-120b`: 0,33 / 0,71. | No entrena con entradas ni salidas. No retiene la inferencia por defecto. Los registros duran hasta 30 días, o nada con Zero Data Retention (disponible para todos). | Titular de la cuenta mayor de 18 años. El cliente responde de las apps que usan menores. | Streaming sí. JSON Schema estricto en `gpt-oss`, pero no junto con streaming. |
| **Cloudflare Workers AI** | 10.000 neuronas al día. | 0,011 USD por 1.000 neuronas, con el plan Workers Paid. | No usa el contenido del cliente para entrenar IA generativa. | No figura en las páginas leídas. | Streaming sí. El modo JSON (con `json_schema`) no admite streaming y no incluye `qwen2.5-coder-32b` ni `gpt-oss`. |
| **Gemini API** | Hay nivel gratuito. Sus límites no se publican por modelo. | Gemini 2.5 Flash-Lite: 0,10 / 0,40 USD. | En el nivel gratuito usa las entradas para mejorar productos y puede haber revisión humana. | Mayor de 18 años. No permite apps dirigidas o probablemente usadas por menores de 18. En EEE, Reino Unido y Suiza solo servicios de pago. | Sí, con JSON Schema. |
| **OpenRouter `:free`** | 20 RPM. 50 peticiones al día, o 1.000 tras comprar 10 créditos. | Según el modelo. | Algunos modelos pueden guardar o entrenar con las entradas según los términos de cada proveedor. | Mayor de 18 años. | Según el modelo. |
| **Hugging Face Inference Providers** | Sin créditos para cuentas gratuitas. PRO incluye 2 USD al mes. | Tarifa del proveedor, comprando créditos. | Según el proveedor. | No figura en la página leída. | Según el proveedor. |
| **Mistral** | El modo Free indica «no API usage». | No hay tabla de precios de API en la página pública. | Entrenamiento con opción de exclusión activada por defecto. | No figura para la API. | No verificado. |
| **GitHub Models / Cerebras** | Prototipado con límites del plan de Copilot / solo créditos de prueba. | De pago para producción / desde 10 USD. | — | — | — |

## Recomendación

1. **Groq con `openai/gpt-oss-20b`** es el candidato principal.
   - Es el único que combina no entrenar con los datos, retención cero opcional, latencia muy baja y un coste estimado de unos 0,27 USD por cada 1.000 revisiones.
   - El revisor ya valida el JSON en el servidor, así que puede usar streaming sin el modo estricto.
2. **Cloudflare Workers AI** es la alternativa con cuota diaria gratuita, `qwen2.5-coder-32b` y sin entrenamiento. Falta comprobar en sus términos la edad mínima antes de elegirlo.
3. **Descartados por ahora:**
   - Gemini, porque prohíbe apps usadas por menores y entrena con el nivel gratuito.
   - OpenRouter gratuito, por el entrenamiento según el modelo y los 50 RPD.
   - Hugging Face, porque exige pagar créditos.
   - Mistral, porque su documentación pública no permite evaluarlo.

## Antes de activarlo (requiere tu aprobación)

- Una persona mayor de edad abre la cuenta. Hay que activar Zero Data Retention, revisar el uso por menores y añadir el aviso correspondiente en la academia.
- Solo se envía el código, el enunciado y los resultados. Nunca libros, nombres ni correos.
- El nuevo adaptador sigue la misma interfaz que Ollama (`status`, `preload`, `generate` en `server/ai/`).
  - Está desactivado por defecto.
  - Se activa con `AI_PROVIDER` y `AI_ALLOW_REMOTE=true`.
  - La clave va solo en `.env` del servidor.
- Antes de usarlo con estudiantes, se mide con `npm run ai:bench` y los mismos casos.
