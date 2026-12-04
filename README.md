# Fechas Históricas

Almanaque de efemérides de Wikipedia. Elige una fecha para explorar eventos, nacimientos, fallecimientos y festividades. Puedes buscar por texto, filtrar por siglo y guardar favoritos.

## Ejecutar en local

Desde la raíz del proyecto, con Python 3 instalado, ejecuta:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abre http://localhost:8000 en el navegador. La página usa módulos JavaScript y se sirve directamente desde la raíz.

## Dónde está cada parte

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Estructura de la página y controles |
| `css/estilos.css` | Diseño y adaptación a pantallas pequeñas |
| `js/app.js` | Fecha seleccionada, estado de la página y acciones del usuario |
| `js/api.js` | Consultas a Wikimedia y preparación de las entradas |
| `js/interfaz.js` | Tarjetas, mensajes y presentación de resultados |
| `js/filtros.js` | Búsqueda por texto, selección de siglo y orden cronológico |
| `js/favoritos.js` | Lectura y escritura de favoritos en el navegador |
| `assets/img/` | Carpeta para imágenes locales |
| `assets/img/.gitkeep` | Permite incluir la carpeta vacía en Git |
| `.gitignore` | Excluye dependencias locales, registros y archivos del sistema |
| `.openai/hosting.json` | Indica que el sitio estático se sirve desde la raíz |
| `README.md` | Instrucciones de ejecución y recorrido por el código |

## Seguir una consulta en el código

1. En `app.js`, `loadDay()` lee el valor del calendario. Por ejemplo, de `2026-12-03` extrae `12/03` (mes/día) para buscar hechos de distintos años.
2. En `api.js`, `getDayEvents()` consulta Wikimedia en español. Si falla, prueba en inglés. Las consultas correctas quedan en memoria hasta que se recarga la página.
3. En `interfaz.js`, `showResults()` usa los filtros para decidir qué entradas mostrar y crea sus tarjetas. Si ambas consultas fallan, la aplicación ofrece **Reintentar**.
4. Al pulsar **Guardar**, `favoritos.js` actualiza los favoritos en `localStorage` para que sigan disponibles en la siguiente visita desde el mismo navegador y sitio.

## Guía de funciones

### js/app.js

| Función | Qué hace |
| --- | --- |
| `initialize` | Crea las pestañas, conecta los controles, selecciona la fecha local de hoy e inicia la primera consulta. Al elegir una pestaña, cambia la categoría y reinicia el filtro de siglo. |
| `loadDay` | Cancela la petición anterior, extrae mes y día, actualiza el calendario y solicita los datos. Solo la consulta vigente puede actualizar la pantalla. |
| `render` | Pasa el estado actual y las acciones de guardar y reintentar a la interfaz. |
| `saveEntry` | Actualiza los favoritos, dibuja el resultado, devuelve el foco al control correspondiente y avisa si el cambio solo se guardó en memoria. |
| `toggleFavoritesView` | Alterna entre las entradas del día y los favoritos, y limpia la búsqueda y el siglo. |

### js/api.js

| Función | Qué hace |
| --- | --- |
| `getDayEvents` | Reutiliza los resultados ya consultados. Para fechas nuevas prueba español e inglés en ese orden. Devuelve las entradas y el aviso de idioma, o `null` si la consulta falla o se cancela. |
| `fetchFeed` | Solicita los datos, comprueba la respuesta HTTP y lee el JSON. La función interna `cancel` interrumpe el intento al cambiar de fecha o tras ocho segundos. Al terminar se limpian el temporizador y el listener. |
| `normalizeFeed` | Verifica las cuatro categorías, descarta entradas sin texto y prepara los campos que necesitan las tarjetas. Conserva el identificador que reconoce los favoritos anteriores. |
| `safeUrl` | Acepta únicamente direcciones HTTPS válidas. La interfaz también la aplica al leer enlaces e imágenes de favoritos almacenados. |

### js/interfaz.js

| Función | Qué hace |
| --- | --- |
| `byId` | Localiza un control por su identificador en el HTML. |
| `createElement` | Crea un nodo y asigna su texto mediante `textContent`, de modo que el navegador muestra el contenido externo como texto. |
| `showCalendar` | Actualiza mes, día y día de la semana en el calendario visual. |
| `dayLabel` | Convierte el mes y día de la consulta en una etiqueta como «3 de diciembre». |
| `yearLabel` | Presenta el año de la entrada, incluida la indicación «a. C.» o «Anual» cuando corresponde. |
| `updatePeriods` | Llena el selector con los siglos de la categoría o de los favoritos y mantiene la selección si sigue disponible. |
| `createCard` | Construye una tarjeta con año, descripción y botón de guardado. Añade el enlace y la imagen cuando tienen una dirección válida. Si la imagen falla, la retira de la tarjeta. |
| `resultCount` | Da formato al mensaje de cero, uno o varios resultados. |
| `showResults` | Elige las entradas de la vista, aplica los filtros y actualiza las tarjetas, pestañas, contadores y mensajes. Muestra **Reintentar** cuando falla la consulta. |
| `focusFavoriteButton` | Restaura el foco después de guardar o quitar una entrada, incluso al quitar el último favorito. |
| `focusRandomCard` | Elige una tarjeta visible al azar, la enfoca y la desplaza al centro de la pantalla. |

### js/filtros.js

| Función | Qué hace |
| --- | --- |
| `centuryOf` | Calcula el siglo de un año y conserva el signo para los años anteriores a nuestra era. Las entradas sin año quedan sin siglo. |
| `searchableText` | Convierte el texto a minúsculas y elimina las marcas de acento para la búsqueda. |
| `availableCenturies` | Devuelve los siglos presentes en las entradas, ordenados y sin duplicados. |
| `filterEntries` | Combina la búsqueda por texto con el siglo elegido y ordena los resultados por año. Las entradas sin año aparecen al final. |

### js/favoritos.js

| Función | Qué hace |
| --- | --- |
| `isStoredEntry` | Comprueba los campos necesarios para identificar y mostrar una entrada guardada. |
| `readFavorites` | Lee la clave `almanaque.favoritos` y conserva las entradas válidas. Si el navegador bloquea la lectura o el JSON está dañado, devuelve una lista vacía. |
| `toggleFavorite` | Añade o quita la entrada y devuelve la lista actualizada junto con una indicación de si se pudo guardar entre visitas. |
