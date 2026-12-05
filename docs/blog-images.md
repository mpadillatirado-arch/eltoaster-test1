# Fotos del blog y del newsletter (Pixabay)

Desde el 5 de diciembre de 2026 las fotos nuevas salen de Pixabay, con una regla:
**una foto no se repite** en el blog. Cada noticia, el dato curioso, la nota de punto
de venta y las "3 cosas" llevan su propia foto.

Las publicaciones anteriores conservan sus fotos (Unsplash o Wikimedia).

## Cómo se garantiza

- **Base de datos:** el índice único `blog_posts_pixabay_photo_once` impide usar la misma
  foto en dos publicaciones del mismo idioma (compara el id en `/blog/pixabay-<id>.jpg`).
  Siguen activos los índices de Unsplash y Pexels.
- **Al elegir:** `tools/blog-images/pixabay-pick.mjs` busca y deja fuera las usadas (`--exclude`).
- **Antes de enviar:** la función `image-review` manda a Mario un correo con todas las
  fotos de la edición, marca las repetidas y las publicaciones sin foto.

## La llave de Pixabay

Es gratis: con sesión iniciada aparece en https://pixabay.com/api/docs/. Se guarda en
`~/.claude/secrets/pixabay.key` (o `PIXABAY_API_KEY`). No va en el repositorio ni en el chat.

## Reglas de Pixabay que seguimos

- **No se enlazan directo:** cada foto elegida se descarga a `public/blog/`
  (`pixabay-pick.mjs --save <id> --out public/blog`), se sube a `main` y se usa como
  `https://eltoaster.com/blog/pixabay-<id>.jpg`.
- **Crédito:** "Foto: <fotógrafo> / Pixabay", enlazado a la página de la foto.
- **Límite:** 100 búsquedas por minuto; las respuestas se guardan 24 horas. Sin descargas masivas.

## Dónde va la foto de cada sección

| Publicación | Dónde se guarda |
|---|---|
| Noticia | `blog_posts.image_url` (+ `image_credit`, `image_credit_url`) al publicarla |
| Dato curioso | `newsletter_sends.content.<es/en>.fun_fact.image_url` y sus créditos |
| Punto de venta | `content.<es/en>.pos.image_url` y sus créditos |
| 3 cosas | `content.<es/en>.business_image.image_url` y sus créditos |

Sin foto propia, el blog usa una imagen de archivo como antes.

## Calendario semanal

| Cuándo (hora de Arizona) | Qué pasa |
|---|---|
| Jueves 9:00 | Se prepara la edición, se eligen y publican las fotos, y llegan a Mario dos correos: la prueba del newsletter y la revisión de fotos |
| Viernes 8:00 | El newsletter sale a la lista (si Mario lo aprobó desde la prueba) |
| Viernes 9:00 | El blog muestra las notas de la edición |
