# VetLuna

VetLuna es un PMV para organizar los cuidados, tratamientos y administraciones de cada mascota. Está preparado para una demostración académica y pruebas de usabilidad con datos ficticios.

## Requisitos e instalación

- Node.js 24 y npm. La instalación y el build se verificaron con Node.js 24.11.0.
- Next.js 16.4.6 con App Router, React 19.3, TypeScript 5.9 y Tailwind CSS 4.3.3. Los controles reutilizables usan shadcn/ui y Radix.
- La configuración local funciona sin variables de entorno.

```sh
npm ci
npm run dev
```

Abre [VetLuna en el navegador](http://localhost:3000).

## Comprobaciones y producción

```sh
npm run lint
npx tsc --noEmit
npm run build
npm run start
```

`npm run start` sirve la compilación de producción. Para publicar el PMV, despliega el proyecto en un alojamiento con soporte para Next.js y Node.js, configura HTTPS y verifica los recorridos en la URL final. El dominio de producción tendrá su propio almacenamiento local.

## Funcionalidades

- **Resumen** con la mascota seleccionada, próximos cuidados, alerta y acceso directo a cuidados vencidos, tratamientos activos y últimas administraciones.
- **Mascotas** con selección, alta, edición, foto local y eliminación confirmada. Al eliminar una mascota se eliminan sus registros asociados.
- **Cuidados** por fecha y con filtros de tipo y estado. El estado se calcula con la fecha local del dispositivo. Próximo corresponde a hoy y los siete días siguientes. El estado Realizado se registra manualmente.
- **Tratamientos** activos, programados y anteriores. La duración prevista se calcula a partir de las fechas registradas, incluyendo el día de inicio y el de fin. Se pueden editar y cerrar los tratamientos activos.
- **Administraciones** confirmadas por el usuario, con fecha, hora, indicación registrada, horario opcional y observación. Un tratamiento finalizado admite capturas anteriores dentro de su periodo, hasta la fecha efectiva de cierre.
- **Correcciones y anulaciones** con confirmación y motivo. El historial conserva los datos anteriores y la fecha del cambio. El resumen compartido usa los datos corregidos y excluye las anulaciones.
- **Expediente** con datos generales, cuidados, tratamientos, administraciones y cronología por mascota.
- **Resumen compartible** en texto, mediante la opción nativa del dispositivo o el portapapeles.

El sistema registra indicaciones ingresadas por el usuario. Los datos ficticios de Luna son material de demostración y no constituyen instrucciones veterinarias.

Para la misma mascota y tratamiento se bloquea la coincidencia exacta de fecha y hora o de fecha y horario asociado. Si al menos una entrada carece de horario asociado y las horas difieren en cinco minutos o menos, VetLuna muestra las coincidencias y pide confirmación. El umbral se ajusta con `duplicateWindowMinutes` en `src/features/vetluna/dose-validation.ts`. Es una comprobación de integridad del registro.

## Demostración

En la primera visita se crea el perfil ficticio de **Luna**, identificado como **Demostración**. Los próximos cuidados y el tratamiento de ejemplo se fechan respecto del día de creación. El tratamiento histórico mantiene sus fechas de 2025.

En **Expediente**, elige **Restaurar demostración** y confirma. Esto reemplaza el perfil y los registros de Luna por los originales de ejemplo con fechas próximas actualizadas. Las demás mascotas conservan sus registros. La acción también está disponible si eliminaste todas las mascotas.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/app/` | Entrada del App Router, metadatos, manifiesto y estilos globales |
| `src/features/vetluna/` | Pantallas, formularios, modelo versionado, demostración y almacenamiento |
| `src/components/ui/` | Controles compartidos de interfaz |
| `public/vetluna-assets/` y `public/sw.js` | Identidad visual y caché de la aplicación para producción |
| `docs/DESIGN.md` | Guía visual de VetLuna |

## Almacenamiento y límites

VetLuna guarda el esquema local v1 en `localStorage` del navegador. El historial de revisiones es un campo opcional y se agrega al corregir o anular una administración. Los registros previos se leen sin reescribirlos. La primera carga migra la hora de administración de la versión previa, si existe, al tratamiento histórico de Luna. Los cambios se reflejan en las pestañas abiertas del mismo origen. En los navegadores con Web Locks, la escritura se coordina entre pestañas.

Cada navegador, perfil y dominio conserva sus propios datos. Borrar los datos del sitio o cambiar de dispositivo impide acceder al expediente anterior. La aplicación funciona sin cuentas, servidor de datos, respaldo automático ni sincronización con clínicas. El resumen compartible es texto y refleja el momento en que se genera. El uso sin conexión en producción requiere una primera visita conectada para preparar la caché.
