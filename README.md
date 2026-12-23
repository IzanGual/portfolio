# izangual.de

El porfolio de Izan Gual: una portada con todos los proyectos y una página para cada uno, en español e inglés.

Son páginas estáticas: un pequeño programa de Node las escribe en `dist/` y cualquier servidor web las sirve. No hay librerías en el navegador, ni cookies, ni rastreadores.

## Cambiar algo

| Quiero… | Dónde |
|---|---|
| Cambiar un texto de la portada, el recorrido o el contacto | `contenido/sitio.mjs` |
| Cambiar un proyecto, o añadir uno | `contenido/proyectos.mjs` |
| Dibujar su azulejo | `src/motivos.mjs` |
| Añadir una captura | `publico/img/<nombre>-390.webp` y `-780.webp`, y su medida en `publico/medidas.json` |
| Tocar el diseño | `src/estilos.css` y `src/plantilla.mjs` |

Los proyectos salen en el orden del fichero. Un enlace con `activo: false` no se enseña en ningún sitio.

## Órdenes

```
npm install
npm run dev         # la web en http://localhost:4300, y se rehace al guardar
npm run build       # escribe dist/
npm run imagenes    # iconos y tarjetas para compartir (tras cambiar un nombre, una frase o un azulejo)
npm run enlaces     # abre cada enlace de fuera: enciende los que ya responden y apaga los que no
npm run comprobar   # abre todas las páginas en cinco tamaños, en claro y oscuro, y sin conexión
```

`imagenes` y `comprobar` usan el Chrome instalado en el ordenador (o el que diga la variable `CHROME`). Para revisar la web ya publicada: `npm run comprobar -- https://izangual.de`.

## Publicar

`npm run build` y subir **el contenido** de `dist/` a la carpeta web de `izangual.de`, con el fichero oculto `.htaccess`. Al cambiar un texto, actualizar también `ACTUALIZADO` en `contenido/sitio.mjs`.

## Licencias

La letra es [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), del Braille Institute, con licencia SIL Open Font 1.1.
