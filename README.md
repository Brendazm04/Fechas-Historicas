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

## Seguir una consulta en el código

1. En `app.js`, `loadDay()` lee el valor del calendario. Por ejemplo, de `2026-12-03` extrae `12/03` (mes/día) para buscar hechos de distintos años.
2. En `api.js`, `getDayEvents()` consulta Wikimedia en español. Si falla, prueba en inglés. Las consultas correctas quedan en memoria hasta que se recarga la página.
3. En `interfaz.js`, `showResults()` usa los filtros para decidir qué entradas mostrar y crea sus tarjetas. Si ambas consultas fallan, la aplicación ofrece **Reintentar**.
4. Al pulsar **Guardar**, `favoritos.js` actualiza los favoritos en `localStorage` para que sigan disponibles en la siguiente visita desde el mismo navegador y sitio.
