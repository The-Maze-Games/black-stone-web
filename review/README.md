# Revisión interna (`/review/`)

Vistas de prueba para revisar contra el libro cómo se muestra cada parte antes de llevarla a la app.
No están enlazadas desde la app, llevan `noindex` y piden una clave (la tiene Giovani).

## Convención para añadir o rellenar una vista

- Cada vista vive en `review/<id>/index.html`. Ids: `reglas`, `items`, `habitantes`, `condiciones`, `descripciones`.
- En el `<head>`, en este orden:
  ```html
  <meta name="robots" content="noindex, nofollow, noarchive">
  <link rel="stylesheet" href="../../css/app.css">
  <link rel="stylesheet" href="../shell.css">
  <script src="../shell.js"></script>
  ```
- `<body data-section="<id>">` y el contenido dentro de `<main class="rv-main">` (clases útiles: `rv-title`, `rv-lede`).
- La barra de pestañas y la puerta las pone `shell.js`; no las copies.
- Datos: lee con `fetch("../../data/...")` o `../../db/...`. Archivos propios de la vista, dentro de su carpeta.
- Estilos propios: en un `<style>` de la página o `review/<id>/view.css`, con prefijo propio, sin tocar `css/app.css`.
- Cuando la vista esté lista para Giovani, cambia su `status` en `SECTIONS` de `shell.js` a `"revision"`
  (y a `"aprobada"` cuando la apruebe). Para añadir otra vista: una línea en `SECTIONS` y su carpeta.
- No añadas `review/` a `sw.js`: no hace falta sin conexión.

## Qué protege la clave (y qué no)

GitHub Pages gratis es público y el repositorio también. La clave solo esconde las páginas a quien llegue
por casualidad o por un buscador. Quien abra el código en GitHub puede leer todo. No pongas aquí nada
que no pueda ser público.
