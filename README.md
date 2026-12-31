# Mis cartas Pokémon

Catálogo personal de 30 aniversario, Perfect Order, Chaos Rising, Pitch Black, Delta Reign, Storm Emeralda (la japonesa de Delta Reign), Black Bolt, White Flare, las promos de Mega Evolución y las energías básicas (1,313 cartas): buscar una carta, apartar las que quieres y marcar las que ya te salieron, en qué versión y cuántas copias tienes.

Página: https://crissarroyo.github.io/mis-cartas/

## Versiones y copias

Cada carta lleva la cuenta por versión, con los nombres que usan Collectr y TCGplayer:

- **Normal**: comunes, infrecuentes y energías. **Holo**: de rara para arriba, todo 30 aniversario y casi todas las promos. **Cosmos Holo**: las promos de blíster.
- **Reverse Holo**: las comunes, infrecuentes y raras de cada expansión, y las energías. En 30 aniversario solo existe en 7 cartas de los mazos.
- **Poké Ball Pattern** y **Master Ball Pattern**: en Black Bolt y White Flare.
- Las que no salen en sobres, en las cartas que las tienen: Cosmos Holo, Non-Holo, Cracked Ice Holo, Jumbo, Pokémon Center, Staff y las que llevan sello.

No están las que todavía no tienen número o precio en TCGplayer, ni las de Prize Pack y ligas. Lo marcado antes de separar versiones cuenta como la primera de cada carta. Se guarda por el lugar que ocupa cada versión en `cartas.js`: una versión nueva va siempre al final.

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

- `precios/actualiza.mjs`: pone al día precios, dólar y fecha. Corre solo cada día a las 15:07 (CDMX) desde GitHub Actions; también se puede correr a mano en Actions, «Precios del día». Si faltan datos no cambia nada. Una colección nueva necesita su grupo de TCGplayer en `GRUPOS`.

Las ilustraciones se cargan desde TCGdex y TCGplayer; no están copiadas aquí. La letra es Archivo, con licencia OFL (`letra/OFL.txt`).

Página personal, sin relación con Pokémon, Nintendo, Creatures ni GAME FREAK.
