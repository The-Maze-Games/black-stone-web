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

## Texto íntegro del libro: solo cifrado

El repo y Pages son públicos. Lo que copia el libro palabra por palabra (descripciones completas,
reglas íntegras) **no se sube en claro**, ni en `data/` ni en `review/`:

1. Guarda el original en claro fuera del repo: `/mnt/project-files/revision-privada/<id>/`.
2. Cífralo: `python tools/review_crypt.py cifrar original.json review/<id>/<nombre>.enc.json`
   (la clave la lee de `/mnt/project-files/revision-privada/clave.txt`; no la escribas en el repo).
3. En la página: `const datos = await BSReview.loadSecret("<nombre>.enc.json");`
   (espera a que se pase la puerta y descifra en el navegador).

Resúmenes y paráfrasis propias pueden ir en claro.

## Qué protege la clave (y qué no)

- Las páginas de `/review/` no están enlazadas, llevan `noindex` y piden la clave: quien llegue por
  casualidad no ve nada. Pero su HTML y los datos en claro se pueden leer en GitHub.
- Los `*.enc.json` sí están protegidos (AES-256-GCM, clave derivada con PBKDF2): sin la clave no se leen,
  ni en GitHub.
- Si la clave se filtra, se cambia: nueva huella en `shell.js` y volver a cifrar los `*.enc.json`.
