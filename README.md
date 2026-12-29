# izangual.de

El porfolio de Izan Gual: un muro de azulejos con todos los proyectos y una página para cada uno, en español e inglés.

## Añadir un proyecto

### Desde el teléfono

1. Abre **[Proyecto nuevo](https://github.com/IzanGual/portfolio/new/main?filename=contenido/proyectos/mi-proyecto.md&value=nombre%3A%20%0Afrase%3A%20%0Aestado%3A%20en%20pruebas%0Acon%3A%20%0Aenlace%3A%20%0A%0A%23%23%20Qu%C3%A9%20problema%20resuelve%0A%0A%0A%23%23%20Qu%C3%A9%20hago%20yo%0A%0A%0A%23%23%20Qu%C3%A9%20se%20puede%20hacer%0A-%20%0A)**: sale la ficha con los huecos puestos.
2. Rellénala y cambia `mi-proyecto` por su nombre.
3. Pulsa **Commit changes**. En unos minutos está en la web.

No hay que tocar nada más: su azulejo, su sitio en el muro, su página, la imagen para compartir y lo que leen Google y las IA salen solos.

### Desde el repositorio del proyecto

1. En un repositorio **público** tuyo, crea un fichero `porfolio.md` con la misma ficha.
2. En la portada del repositorio, en *About* → *Topics*, añade `porfolio`.

Entra en la siguiente actualización, cada noche. Para no esperar: [Web](https://github.com/IzanGual/portfolio/actions/workflows/web.yml) → *Run workflow*. Lo que la ficha no diga se toma del repositorio: nombre, descripción, año, lenguajes y enlaces. Para quitarlo, quita la marca.

**Solo entra lo que está marcado.** Un repositorio privado no se publica aunque lleve la marca. Si a una ficha le falta algo, no sale y se apunta en [Proyectos por completar](https://github.com/IzanGual/portfolio/issues), que te avisa al teléfono y se cierra solo.

### La ficha

| Línea | Qué es |
|---|---|
| `nombre`, `frase`, `estado`, `con` | Obligatorias. El estado es `en marcha`, `en pruebas` o `terminado`; `con` es con qué está hecho, separado por comas |
| `enlace` | La dirección, y si quieres el texto del botón: `https://… \| Abrir Eco`. Se pueden poner varias. Solo se enseña si responde |
| `código` | La dirección del código |
| `imagen` | `captura.png \| Qué se ve`. La imagen se sube a [`contenido/imagenes`](contenido/imagenes), o al propio repositorio del proyecto |
| `pie` | Una frase debajo de las imágenes, por ejemplo «Pantalla real, con datos inventados.» |
| `año`, `orden`, `parte de`, `gratis`, `destacado` | El orden es un número: el más bajo va primero. El destacado es la pieza grande |
| `tipo` | `negocio`, `estudios`, `dinero`, `utilidad`, `juego`, `salud`, `diseño` o `programación` |
| `para` | `Android` si no es una web |
| `azulejo` | Un número cualquiera, para que le toque otro dibujo |
| `publicar` | `no` para dejarla guardada sin que salga |

Debajo van los apartados: **Qué problema resuelve** y **Qué hago yo** son obligatorios; **Qué es**, **Qué se puede hacer** y **Cómo está** son opcionales. La versión en inglés es otro fichero igual en `contenido/proyectos/en/` (o `porfolio.en.md` en el repositorio del proyecto); si no está, desde el inglés se abre la página en español.

El repositorio es público: lo que se escribe aquí lo puede leer cualquiera, también las fichas con `publicar: no`.

## Poner al día la experiencia y el CV

Todo sale de un texto, [`contenido/cv.md`](contenido/cv.md): la experiencia y los estudios de la web, el CV en PDF y lo que Ona sabe de ellos.

1. Desde el teléfono o el ordenador, abre **[mi CV](https://github.com/IzanGual/portfolio/edit/main/contenido/cv.md)**.
2. Cambia lo que toque. Para un trabajo nuevo, copia un bloque desde su `##` y ponlo el primero:

```
## Desarrollador de aplicaciones
donde: Nombre de la empresa
cuando: Desde octubre de 2026

Qué haces allí, en una o dos frases.
```

3. Pulsa **Commit changes**.

La línea `publicar`, arriba del todo, enciende (`sí`) o apaga (`no`) el botón del CV. Apagado, el PDF no está en la web. Para verlo antes de encenderlo: `npm run todo` lo deja en `borradores/cv`, que no se sube.

El inglés va en [`contenido/cv.en.md`](contenido/cv.en.md). Las fechas se traducen solas, y lo que falte allí sale en español y se apunta en [Proyectos por completar](https://github.com/IzanGual/portfolio/issues). El PDF ocupa siempre una página: si hay un poco de más, encoge la letra; si hay demasiado, avisa y se queda la versión anterior.

## Cambiar otra cosa

| Quiero… | Dónde |
|---|---|
| Cambiar un proyecto | Su ficha, en [`contenido/proyectos`](contenido/proyectos) |
| Cambiar la portada, «Cómo trabajo», «Sobre mí» o el contacto | `contenido/sitio.mjs` |
| Poner o quitar el WhatsApp | `telefono`, en `contenido/sitio.mjs`. Sale en Contacto, en Ona y en el CV |
| Cambiar lo que Ona puede decir | [`contenido/ona.md`](contenido/ona.md) |
| Tocar el diseño | `src/estilos.css` y `src/plantilla.mjs`, con [la dirección de diseño](DISENO.md) delante |

## Ona

Contesta sobre Izan y sus proyectos con lo que ya dice esta web, y debajo enseña la pieza que toca, con su botón. Cada visita tiene cinco preguntas al día.

- **Cuando se acaban, o si no hay IA,** no se queda muda: busca en el propio dispositivo a qué parte de la web se refiere la persona y la enseña («¿Buscabas esto?»). Eso no cuesta nada y no envía nada a nadie.
- **Con IA** contesta `src/ona.php`, lo único que se ejecuta en el alojamiento. No guarda las conversaciones: solo la cuenta del día.
- **La llave no está aquí.** Va en un fichero `ona-llave.php`, una carpeta por encima de la de la web:

```php
<?php return ['clave' => 'la llave'];
```

Ahí también se pueden cambiar `por_visita` (5), `por_dia` (150 entre todas), `por_mes` (1500), `modelo` y `url`. Sin ese fichero, Ona solo busca.

**Es una puerta abierta que gasta dinero, y por eso cierra ante la duda.** Los límites se cuentan en el servidor, así que recargar la página o borrar sus datos no da más preguntas:

| Freno | Qué para |
|---|---|
| 5 preguntas al día por conexión a internet | A una persona que insiste, aunque cambie de navegador |
| 10 intentos al día por conexión, fallen o no | A quien provoca fallos para no gastar sus preguntas |
| 150 al día y 1500 al mes entre todas | Un ataque desde muchas conexiones a la vez |
| Tamaño de lo que se pregunta y de lo que se contesta | Preguntas enormes o respuestas sin fin |
| El tope de gasto de la propia llave | Todo lo demás |

Si la cuenta no se puede leer o guardar, no se llama a la IA. `npm run comprobar` calcula lo que costaría el peor mes y falla si pasa de 4 $. Cuando salta un freno, la web sigue igual y Ona busca sin gastar.

## Cómo se actualiza

Con cada cambio en `main`, y cada noche, GitHub lee los repositorios marcados, mira qué enlaces responden, monta la web, abre todas las páginas para comprobarlas y deja el resultado en la rama [`web`](https://github.com/IzanGual/portfolio/tree/web). GitHub avisa entonces al alojamiento, que trae esa rama y la publica: no hay que entrar en ningún panel. Si algo falla, se queda publicada la versión anterior. Para esto no hay contraseñas ni llaves.

Si en 60 días no se cambia nada, GitHub apaga la actualización de cada noche y avisa por correo; se vuelve a encender con un botón en [Web](https://github.com/IzanGual/portfolio/actions/workflows/web.yml).

## En el ordenador

```
npm install
npm run dev         # la web en http://localhost:4300, y se rehace al guardar
npm run traer       # lee los repositorios marcados y mira qué enlaces responden
npm run todo        # monta dist/ con sus imágenes
npm run comprobar   # abre todas las páginas en cinco tamaños, en claro y oscuro y sin conexión, y habla con Ona
```

`todo` y `comprobar` usan el Chrome instalado (o el que diga la variable `CHROME`). Para revisar la web ya publicada: `npm run comprobar -- https://izangual.de`.

Son páginas estáticas, escritas por un programa pequeño de Node; solo Ona necesita PHP. No hay librerías en el navegador, ni cookies, ni rastreadores.

## Licencias

La letra es [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), del Braille Institute, con licencia SIL Open Font 1.1.
