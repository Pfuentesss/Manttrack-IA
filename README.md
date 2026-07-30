# MantTrack IA - Prototipo funcional

Aplicación web local desarrollada para la Solemne 1 de Taller de Innovación y Emprendimiento.

## Funciones implementadas

- Inicio de sesión con perfiles de operador, técnico y supervisor.
- Dashboard con indicadores y condición de activos.
- Registro de fallas desde terreno.
- Adjuntar evidencia fotográfica con compresión automática.
- Lectura QR cuando el navegador admite `BarcodeDetector`, con ingreso manual como respaldo.
- Análisis de criticidad mediante reglas transparentes.
- Generación automática de incidencias y órdenes de trabajo.
- Asignación de responsables y actualización de estados.
- Historial trazable de eventos.
- Registro de equipos.
- Exportación de respaldo JSON y órdenes de trabajo en CSV.
- Diseño adaptable a computador y teléfono.

## Cómo ejecutar en Windows

1. Descomprima la carpeta.
2. Haga doble clic en `start_app.bat`.
3. Se abrirá el navegador en `http://localhost:8000`.

También puede abrir `index.html` directamente. Para utilizar cámara/QR y algunas funciones del navegador se recomienda ejecutar el servidor local.

## Usuarios de demostración

- `operador@manttrack.cl` / `demo123`
- `tecnico@manttrack.cl` / `demo123`
- `supervisor@manttrack.cl` / `demo123`

## Alcance

Los datos se almacenan en `localStorage`, dentro del navegador. El análisis de criticidad es un motor de reglas explicable, no un modelo de aprendizaje automático entrenado. Esto permite demostrar el flujo funcional sin afirmar capacidades productivas que todavía no han sido desarrolladas.

## Publicación

La carpeta está preparada para publicarse como sitio estático en GitHub Pages, Netlify o Cloudflare Pages. Consulte `PUBLICAR_GITHUB_PAGES.md`.
