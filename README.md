# Mis cartas Pokémon

Catálogo personal de 30 aniversario, Perfect Order, Chaos Rising, Pitch Black, Delta Reign, Black Bolt, White Flare y las promos de Mega Evolución (1,168 cartas): buscar una carta, apartar las que quieres y marcar las que ya te salieron, en qué versión y cuántas copias tienes.

Página: https://crissarroyo.github.io/mis-cartas/

## Versiones y copias

Cada carta lleva la cuenta por versión: normal, brillosa (reverse holo) y, en Black Bolt y White Flare, también Poké Ball y Master Ball. Las cartas que solo existen de una forma llevan una sola cuenta. Lo marcado antes de separar versiones cuenta como normal.

## Dónde se guarda

- **En el aparato.** Sin hacer nada, las marcas se quedan en el navegador.
- **En una cuenta de Google.** Es opcional. Solo la ve su dueño.
- **En una colección compartida.** La página crea una liga con una clave al azar de 22 caracteres. Quien la tiene ve y marca la misma colección, sin iniciar sesión.

Lo de la nube está en el proyecto `mis-cartas-tcg` de Firebase, con el plan sin costo. Sus permisos están en `firestore.rules`; si cambian ahí, hay que publicarlos también en la consola de Firebase. Aceptan hasta 1,000 cartas marcadas por colección.

## Archivos

- `cartas.js`: la lista de cartas con rareza, versiones, precio de referencia de cada una e ilustración.
- `app.js`: la página. Las colecciones están al principio, en `COL`.
- `brillo.js`: el brillo y el movimiento 3D.
- `nube.js`: cuenta de Google y colección compartida.

Las ilustraciones se cargan desde TCGdex y TCGplayer; no están copiadas aquí. La letra es Archivo, con licencia OFL (`letra/OFL.txt`).

Página personal, sin relación con Pokémon, Nintendo, Creatures ni GAME FREAK.
