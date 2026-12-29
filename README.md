# Mis cartas Pokémon

Catálogo personal de 30 aniversario, Chaos Rising, Pitch Black y Delta Reign (582 cartas): buscar una carta, apartar las que quieres y marcar las que ya te salieron.

Página: https://crissarroyo.github.io/mis-cartas/

## Dónde se guarda

- **En el aparato.** Sin hacer nada, las marcas se quedan en el navegador.
- **En una cuenta de Google.** Es opcional. Solo la ve su dueño.
- **En una colección compartida.** La página crea una liga con una clave al azar de 22 caracteres. Quien la tiene ve y marca la misma colección, sin iniciar sesión.

Lo de la nube está en el proyecto `mis-cartas-tcg` de Firebase, con el plan sin costo. Sus permisos están en `firestore.rules`; si cambian ahí, hay que publicarlos también en la consola de Firebase.

## Archivos

- `cartas.js`: la lista de cartas con rareza, precio de referencia e ilustración.
- `app.js`: la página.
- `brillo.js`: el brillo y el movimiento 3D.
- `nube.js`: cuenta de Google y colección compartida.

Las ilustraciones se cargan desde TCGdex y TCGplayer; no están copiadas aquí. La letra es Archivo, con licencia OFL (`letra/OFL.txt`).

Página personal, sin relación con Pokémon, Nintendo, Creatures ni GAME FREAK.
