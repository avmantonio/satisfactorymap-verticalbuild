# Modelos GLB del visor regional

## Selección del 14 de diciembre de 2026

La raíz local es `game_data/generated/models3d/`. Cada fila corresponde a una
carpeta de estudio. El registro de aprobación debe acompañar
a los GLB al trasladarlos a otra máquina. Las rutas exactas están en
[`STUDIES`](../tools/regional_deliveries.py).

| Estudio | Entregas activas | Evidencia |
|---|---|---|
| advanced-production | Particle Accelerator y Converter r02, Quantum Encoder r03 | `current-deliveries.json` |
| depot-well-extractor | Dimensional Depot Uploader, Resource Well Extractor y Resource Well Pressurizer | `approvals.json` |
| portals-alien-power | Main Portal, Satellite Portal y Alien Power Augmenter | `visual-approval.json` |
| sink-train-station | AWESOME Sink, Train Station y plataformas de carga sólida y fluida R1 | `approval-R1.json` |
| truck-stations-hub | Truck Station, Fluid Truck Station, The HUB y HUB Terminal R1 | `approval-R1.json` |
| core-production-clean-rebuild-r2 | Constructor, Foundry y Assembler R2 | `approval-R2.json` |
| conveyor-lifts-study | Conveyor Lift Mk1–Mk6 R4, sin bandeja | `r4/visual-approval.json` |

## Segunda pasada de revisión personal

El registro local `segunda-pasada-aprobaciones.json` en la raíz de modelos
vincula 26 aprobaciones visuales a sus rutas y SHA-256. La del Constructor
quedó sustituida por la R2 de `core-production-clean-rebuild-r2`. Junto con
las 17 entregas anteriores y las dos clases nuevas de la R2 (Foundry y
Assembler), eran 45 clases. Con los seis elevadores R4 son 51.

| Galería | Entregas activas |
|---|---|
| 02, 04–07 | Blender, Packager, Refinery y Manufacturer |
| 08–11 | Fuel Generator, Coal Generator, Nuclear Power Plant r02 y Geothermal Generator |
| 12–13 | Smelter y Water Extractor r03 |
| 14–17 | Miner Mk2 y Mk3 r01, Storage Mk1 y Mk2 r04 |
| 18–27 | Merger, Priority Merger, Splitter, Smart Splitter y Programmable Splitter, normales y Lift r2 |
| 32 | Lookout Tower |

Se conserva la representación previa para Conveyor Pole Stackable
(cambios solicitados), Power Pole Mk1–Mk3 y Power Storage (sin decisión).
La aprobación visual de Smelter y Water Extractor no resuelve las observaciones
técnicas de soporte de sus estudios.

## Elevadores y conexión directa

La excepción al GLB de un solo nodo es R4: `bottom`, `shaft` y `top` se
instancian por separado. La distancia de 6 m y el giro de 90° son solo la
pose de autoría. `liftAssembly.js` deshace esa pose, conserva ambos cabezales
y ajusta el cuerpo a `mTopTransform`. Si los cabezales se tocan se omite el
tramo intermedio. Sin GLB se mantiene la receta procedural.

`topTransform.connectedOwners`, opcional, contiene dos índices de ocupante
o `null`, en orden `ConveyorAny0` (actor) y `ConveyorAny1` (extremo relativo),
incluso en descenso. Solo se incluyen enlaces `mConnectedComponent` recíprocos
entre actores admitidos. La geometría de la máquina enlazada sirve para medir
el hueco en los laterales de la boca, nunca para descubrir vecinos. Un fuelle
es visible solo con ambos actores visibles; no sustituye una cinta, no rellena
una reserva y se omite si no hay superficie verificable o los marcos se solapan.

## Compilación y validación

1. Al promover otra entrega, comprobar la revisión vigente y su aprobación
   visual por SHA-256. Actualizar la clase y la ruta en `STUDIES` y, si cambia
   el formato del registro, adaptar `approved_hash`.
2. Trasladar la entrega aprobada dentro del visor con el paso de estudio
   `py tools/regional_deliveries.py` (separado del build normal; `build_site.py`
   nunca lo importa). El paso copia solo los GLB cuyo registro de aprobación
   coincide por SHA-256 a `map/static/map/regional_models/` y reescribe
   `deliveries.js` con nombres versionados por contenido; commitear ambos. El
   build normal después solo copia estáticos a `dist/`: sin ese traslado
   previo, el catálogo versionado queda vacío y se usan las formas
   procedurales. Los estudios y registros de aprobación en
   `game_data/generated/models3d/` siguen siendo datos locales ignorados por
   Git; para estudiar en otra máquina deben existir allí.
3. Ejecutar `py tools/build_site.py` (con un WASM local ya compilado se puede
   usar `--skip-wasm`), `py tools/check_regional_assets.py`,
   `node tools/check_regional_wire.mjs` y
   `py tools/ui_behaviour.py --serve --suite renderer`. La prueba de render
   recorre las clases publicadas, así que comprobar también el número de
   modelos indicado por el paso de traslado.

Cada región solicita una vez cada clase presente. Si falla un archivo se usa la
forma anterior de esa clase. El lector admite un nodo con rotación y traslación, triángulos
indexados, posiciones y normales float32 y colores por vértice o material con alfa opcional.
Las coordenadas GLB (X,Z,Y) se convierten a (X,Y,Z) del actor en metros,
invirtiendo el orden de los triángulos. Se conserva el pivote original.
Los GLB de la R2 exportan el factor por defecto de Blender (gris uniforme
0,8) en sus cuatro materiales; en ese caso `glb.js` aplica la paleta del
estudio por nombre de material (Shell, Steel, Iron, Signal). Un factor con
color siempre prevalece sobre la paleta.
El terminal del HUB se dibuja como actor independiente y se filtra por origen
cuando carece de volumen. La geometría visual no modifica la ocupación.
