# Spec: Contadores regionales en el visor 3D

## 1. Resumen ejecutivo

Al abrir el visor 3D de una región, los contadores de las clases representadas en la escena deben reflejar los objetos admitidos en esa región, en vez del total del save. Los totales de categoría y subcategoría deben recalcularse a partir de esos recuentos regionales. Al salir del visor, la barra lateral vuelve a mostrar los totales originales del save.

El cambio hace coherente la información de filtros con el ámbito de la escena, sin cambiar qué objetos contiene el save ni cómo se consultan o dibujan.

### Objetivos

1. Mostrar el número regional por cada clase que tenga representación en la escena 3D.
2. Actualizar los totales de categoría y subcategoría para que correspondan al mismo conjunto regional.
3. Mantener los filtros operativos y conservar las filas aunque su recuento regional sea cero.
4. Restaurar exactamente los recuentos globales al volver a 2D o al abortar/cerrar la visita.
5. Evitar una nueva extracción del save: usar el modelo regional que ya obtuvo el visor.

### Alcance

- **Incluye:** recuentos temporales por clase para los objetos admitidos en la escena 3D; agregación regional de los totales de categoría y subcategoría; restauración al estado global al terminar la visita.
- **No incluye:** recalcular recursos, coleccionables, vehículos u otras capas que el visor 3D no representa; modificar los filtros de visibilidad; modificar la pertenencia a la región; cambiar el parser, el formato regional o el renderizador.
- **No incluye:** mostrar solamente los objetos que están dibujados en el instante actual tras aplicar filtros de visibilidad o el corte visual de altura. El contador representa la población admitida en la región y permanece estable durante esos cambios visuales.

## 2. Contexto y problema

### Situación actual

La barra lateral construye sus contadores a partir del payload completo del save. El visor 3D, en cambio, consulta los objetos que intersectan el rectángulo y el intervalo Z de la región comprometida, con el límite de altitud vigente al iniciar la visita. El panel lateral permanece visible mientras el visor ocupa el área del mapa, por lo que sus números globales siguen a la vista junto a una escena regional.

El visor ya tiene una lista de ocupantes regionales con su tipo. Los filtros de clase son compartidos: sus cambios alteran la visibilidad de los objetos admitidos en la escena, pero no alteran la población admitida ni los contadores actuales.

### Problema y motivación

Un total global —por ejemplo, 1.600 cimientos— resulta engañoso al inspeccionar una región que contiene alrededor de 100. No indica qué población está cargada en la escena y puede hacer pensar que el visor está tratando de dibujar objetos de otras zonas.

El número global no es una orden de renderizado. El extractor recorre registros candidatos del save para localizar la región; la escena que construye el renderizador procede de los objetos admitidos para esa región. El cambio pedido es de presentación y agregación de recuentos, no de culling/renderizado.

## 3. Diagnóstico técnico

- La barra lateral tiene recuentos de filas y totales agrupados calculados desde los datos generales del save.
- El extractor regional devuelve ocupantes identificados por tipo y limitados a la región efectiva. La admisión considera intersección espacial; un objeto puede contar si su volumen cruza el límite, aunque su centro quede fuera.
- El modelo regional ya es la fuente apropiada para calcular los nuevos contadores: cada ocupante se asocia a un tipo del modelo. Las filas fusionadas pueden agregar varios tipos de clase.
- El renderizador conserva los ocupantes admitidos y aplica por separado visibilidad de filtros y corte visual Z. Por ello el recuento de pertenencia regional puede permanecer estable cuando se oculta una clase o se cambia el corte visual.
- La visita tiene ciclo de vida y rutas de cancelación/error. El override de contadores debe ser transitorio y limpiarse en las mismas rutas que liberan el estado de la visita.
- La función no requiere mantener una segunda copia del save ni hacer una consulta regional adicional.
- No hay migración de datos ni punto de no retorno: el estado global existente se conserva y se restaura al finalizar.

## 4. Arquitectura conceptual

```text
                         ┌──────────────────────────┐
                         │ Save / payload general   │
                         └────────────┬─────────────┘
                                      │ recuentos globales
                                      v
┌──────────────┐   abre región   ┌──────────────────┐
│ Usuario      │ ───────────────>│ Visor regional   │
└──────────────┘                  └────────┬─────────┘
                                           │ consulta existente
                                           v
                                  ┌──────────────────┐
                                  │ Extractor 3D     │
                                  │ admitidos región │
                                  └────────┬─────────┘
                                           │ ocupantes + tipos
                                           v
                                  ┌──────────────────┐
                                  │ Contador regional│
                                  │ por clase        │
                                  └────────┬─────────┘
                                           │ override temporal
                                           v
┌─────────────────┐    sumas      ┌──────────────────┐
│ Filas clase     │ ─────────────>│ Totales categoría│
│                 │                │ y subcategoría   │
└─────────────────┘                └──────────────────┘
                                           │
                            salida/cancelación/error
                                           v
                                  restaurar globales
```

### Responsabilidades

- **Visor regional:** inicia la consulta ya existente, recibe el modelo de la escena y activa/desactiva el estado temporal de recuentos según la visita.
- **Extractor regional:** determina los ocupantes de la región efectiva y sus tipos; conserva su autoridad actual de pertenencia.
- **Contador regional:** agrupa ocupantes por tipo, los agrega a las filas que representan uno o varios tipos y calcula sumas de categoría/subcategoría.
- **Barra lateral:** muestra temporalmente los valores regionales sin perder sus filtros ni el estado global que deberá restaurar.
- **Renderizador 3D:** permanece sin cambios; sigue aplicando filtros y corte visual a la población regional recibida.

Patrón: **override de presentación derivado y reversible**. No se reemplaza ni muta la fuente global de los contadores; se superpone un estado regional de vida acotada a la visita 3D.

## 5. Modelo de datos

No se introducen entidades persistentes ni cambia el formato del save. Se deriva un estado efímero de vista:

- **Recuento por tipo:** mapa de identificador de clase a número de ocupantes regionales admitidos.
- **Recuento de fila:** suma de los recuentos de los tipos que representa la fila. Una fila fusionada suma todos sus tipos constituyentes.
- **Recuento de subcategoría:** suma de las filas regionalizadas pertenecientes a esa subcategoría.
- **Recuento de categoría:** suma de las filas regionalizadas pertenecientes a esa categoría.
- **Recuento global original:** valor calculado al cargar el save; permanece disponible para restaurar la vista 2D.

Restricciones:

- Cada ocupante regional se cuenta una sola vez y se asigna mediante su tipo del modelo regional.
- Una clase representada por la barra lateral puede tener recuento regional cero sin que desaparezca su fila.
- Solo se regionalizan las filas de clases que corresponden a objetos representados en la escena 3D. Las secciones no representadas conservan su comportamiento global y no se reinterpretan como cero.
- El estado regional no se persiste en `localStorage` ni modifica visibilidad, selección o datos del save.

## 6. Lógica de negocio

### Regla 1: población que se cuenta

**Condición:** el visor ha recibido un modelo regional válido.

**Acción:** contar una vez cada ocupante admitido y agruparlo por su tipo. La pertenencia sigue exactamente la semántica del extractor 3D: rectángulo XY, intervalo Z efectivo, volumen/intersección y recorte de rutas cuando corresponda.

**Ejemplo:** si hay 1.600 cimientos en el save y 100 ocupantes de esa clase en el modelo regional, la fila de cimientos muestra 100 mientras la visita esté activa.

### Regla 2: agregación de filas

**Condición:** una fila representa una o varias clases.

**Acción:** mostrar la suma regional de todas sus clases. Si no hay ocupantes admitidos para esas clases, mostrar 0 y conservar la fila.

**Ejemplo:** si una fila fusiona dos variantes con 4 y 3 ocupantes regionales, muestra 7.

### Regla 3: totales agrupados

**Condición:** una categoría o subcategoría contiene filas regionalizadas.

**Acción:** mostrar la suma de sus recuentos regionales; no mantener el total global anterior en el encabezado de ese grupo.

**Ejemplo:** si una subcategoría tiene filas regionales de 12, 0 y 5, su total regional es 17.

### Regla 4: independencia de visibilidad

**Condición:** se activa/desactiva un filtro de clase o se cambia el corte visual Z tras entrar al visor.

**Acción:** cambiar lo dibujado según el comportamiento actual, sin recalcular el contador de pertenencia regional.

**Motivo:** el contador responde a «cuántos objetos de esta clase pertenecen a la región consultada», no a «cuántos se ven ahora mismo».

### Regla 5: restauración

**Condición:** la visita termina, se cancela, falla o el save se invalida.

**Acción:** retirar el override regional y mostrar otra vez los recuentos globales originales. No dejar valores regionales huérfanos en la barra lateral.

## 7. Flujos funcionales

### Abrir visor regional

**Actores:** Usuario, visor regional, extractor regional, contador regional, barra lateral y renderizador 3D.

**Precondiciones:** save activo; región comprometida y válida; visor no ocupado por otra visita.

**Pasos:**

1. El usuario activa el visor 3D para la región comprometida.
2. El visor ejecuta la consulta regional existente.
3. El extractor devuelve la población admitida y sus tipos.
4. El visor construye la escena y la activa.
5. El contador regional calcula los recuentos por clase y los totales de categoría/subcategoría.
6. La barra lateral muestra esos valores; los filtros continúan controlando la visibilidad de la escena.

**Postcondiciones:** el modelo 3D y los contadores describen la misma región admitida; los contadores globales siguen disponibles para restauración.

**Excepciones:**

| Caso | Resultado requerido |
|---|---|
| La consulta se cancela antes de obtener un modelo | No activar override; conservar los totales globales. |
| La consulta o la construcción de escena falla | Cerrar/abortar la visita y asegurar que los totales globales están visibles. |
| El modelo regional no puede mapear una clase | Mantener el manejo de error actual; no mostrar recuentos parciales como si fueran válidos. |
| La región no admite objetos | Mostrar ceros para las filas 3D correspondientes y totales agrupados coherentes; mantener filtros. |

### Cambiar filtros o altura durante la visita

**Actores:** Usuario, barra lateral, filtros compartidos y renderizador 3D.

**Precondiciones:** visor activo y contadores regionales aplicados.

**Pasos:**

1. El usuario cambia una visibilidad de clase o el corte visual.
2. La escena actualiza los objetos dibujados con la lógica existente.
3. Los contadores de población regional y sus sumas de categoría/subcategoría permanecen estables.

**Postcondición:** el estado visual puede variar sin cambiar el ámbito del recuento.

### Volver a 2D

**Actores:** Usuario, visor regional y barra lateral.

**Pasos:**

1. El usuario cierra la visita o esta termina por cancelación/error/invalidez del save.
2. El visor libera la escena y retira el override regional.
3. La barra lateral muestra los recuentos de todo el save.

**Postcondición:** filtros, save y recuentos globales vuelven al estado previo a la visita.

### Secuencia principal

```text
Usuario        Visor 3D       Extractor       Contador       Barra lateral     Escena
  |               |               |               |                |              |
  | abrir región  |               |               |                |              |
  |-------------->| consultar     |               |                |              |
  |               |-------------->| admitir zona  |                |              |
  |               |<--------------| ocupantes     |                |              |
  |               | construir/activar escena ------------------------------->     |
  |               |------------------------------>| agrupar tipos  |              |
  |               |                               |--------------->| mostrar zona |
  |               |                               |                |              |
  | cerrar 2D     |                               |                |              |
  |-------------->| retirar override              |--------------->| mostrar save |
```

El cambio no introduce un nuevo evento compartido ni nuevos suscriptores. La activación y limpieza del recuento se realizan como parte explícita del ciclo de vida de la visita regional.

## 8. Estrategia de transición

No hay migración ni coexistencia entre dos fuentes persistentes. Se introduce el recuento regional como override temporal e incremental:

| Fase | Descripción | Estado al finalizar |
|---|---|---|
| Activación | Tras una respuesta regional válida y una escena activa, mostrar los recuentos regionales. | Visor activo y grupos regionalizados. |
| Limpieza | En salida, cancelación, error o invalidación, retirar el override. | Vista 2D con recuentos globales. |

Rollback: retirar la lógica del override deja intacto el cálculo actual de totales globales. No se requiere revertir ni transformar saves.

## 9. Riesgos

| Riesgo | P | Impacto | Mitigación | Plan B | Cobertura |
|---|---|---|---|---|---|
| Una fila fusionada o sus grupos suman dos veces o pierden clases | M | Medio | Agregar desde el conjunto de tipos representados por cada fila y probar filas fusionadas y grupos anidados | Volver a totales globales si la agregación no puede validarse | `TEST: py tools/ui_behaviour.py --serve --suite 3d hooks` |
| Una salida excepcional deja contadores regionales en la vista 2D | M | Alto | Limpiar el override en todas las rutas de finalización de visita y cubrir error, cancelación y segunda visita | Restaurar globales de forma idempotente al cerrar cualquier visita | `TEST: py tools/ui_behaviour.py --serve --suite 3d hooks stress` |
| El mapa de tipos del modelo regional no coincide con el de la fila visual | B | Medio | Usar el identificador de tipo y la relación de tipos de las filas; no inferir por texto mostrado | No aplicar recuentos parciales; mantener los totales globales y reportar el fallo | `TEST: py tools/ui_behaviour.py --serve --suite hooks` |
| Los usuarios interpretan el recuento como objetos visibles tras filtros/corte Z | M | Medio | Mantener la semántica regional estable y explicitarla en la interfaz/documentación de la feature | Si se requiere conteo visible, tratarlo como una feature distinta con contrato propio | `SMOKE: ocultar una clase y cambiar el corte Z; verificar que cambia la escena pero no el recuento regional` |
| El criterio de intersección del volumen cuenta un objeto cuyo centro está fuera del rectángulo | B | Bajo | Usar la misma población admitida por el extractor 3D; describir el conteo como pertenencia/intersección regional | Aceptar la semántica existente del visor; no duplicar un filtro por centro | `ACCEPTED: la pertenencia regional sigue la semántica geométrica del visor 3D` |

## 10. Decisiones de diseño

### Decisión: contar la población regional admitida, no solo lo dibujado en el instante

- **Contexto:** filtros y corte visual pueden ocultar temporalmente objetos sin cambiar la región consultada.
- **Opciones:** (A) recalcular los contadores en cada cambio de visibilidad/altura; (B) mantener el recuento regional estable.
- **Elegida:** B, porque expresa la población de la zona y conserva la semántica actual de los recuentos de capas, que no disminuyen al apagar un filtro.
- **Consecuencias:** para saber cuántos objetos están efectivamente dibujados se necesitaría un indicador diferente, no estos contadores.

### Decisión: limitar el override a clases representadas por la escena 3D

- **Contexto:** el visor regional no extrae todas las capas del mapa.
- **Opciones:** (A) contar como cero todas las clases no consultadas; (B) regionalizar solo filas representadas en la escena y dejar otras secciones sin modificar.
- **Elegida:** B, para no presentar ausencia de una capa en el visor como ausencia real de objetos en la zona.
- **Consecuencias:** los totales regionales se aplican a las categorías/subcategorías de clases 3D; las secciones ajenas al visor mantienen su total global.

### Decisión: override temporal, no mutación de contadores globales

- **Contexto:** la misma barra lateral sirve para la vista 2D y la visita 3D; la visita puede terminar por varias rutas.
- **Opciones:** (A) reemplazar el dato global; (B) mantenerlo y aplicar/quitar una capa de presentación regional.
- **Elegida:** B, por restaurabilidad y aislamiento de visitas.
- **Consecuencias:** la limpieza debe ser idempotente y ejecutarse en salida, cancelación, error e invalidación de sesión.

## 11. No funcionales

- **Rendimiento:** derivar los recuentos del modelo regional ya recibido, limitado por la admisión existente; no iniciar otra consulta ni recorrer el save desde la interfaz. El coste esperado es lineal en ocupantes admitidos y filas de filtro.
- **Memoria:** conservar solo los datos efímeros necesarios durante la visita; liberarlos junto con el modelo/escena al salir.
- **Privacidad:** no se añade comunicación de red; el save permanece en el dispositivo conforme al diseño existente.
- **Accesibilidad:** las cifras siguen siendo texto asociado a las filas actuales; la actualización no debe eliminar controles ni alterar su foco o interacción.

## 12. Integraciones

No se añade una integración externa ni una API nueva. El visor reutiliza la consulta regional interna y el modelo ya decodificado; la barra lateral reutiliza sus filas, filtros y totales existentes.
