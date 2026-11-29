---
name: VetLuna
description: Sistema visual para organizar expedientes, cuidados y tratamientos de mascotas.
colors:
  fondo: "#ffffff"
  texto: "#162d40"
  titulos: "#15465f"
  accion: "#234e66"
  accion-hover: "#163e55"
  azul-suave: "#e0eff6"
  resaltado: "#f2f7f9"
  texto-secundario: "#526370"
  separador: "#d5dfe4"
  borde-campo: "#aebdc6"
  foco: "#4281a2"
  programada: "#28516a"
  administrada-fondo: "#dfefdf"
  administrada-texto: "#315f41"
  pendiente-fondo: "#ebedf0"
  pendiente-texto: "#495563"
  cuidado-fondo: "#d8ebf5"
  cuidado-texto: "#113e56"
  vencido-fondo: "#f6e9df"
  vencido-texto: "#754526"
  error-texto: "#8b2c27"
rounded:
  campo: "5px"
  accion: "6px"
  aviso: "8px"
  dialogo: "12px"
spacing:
  contenido-movil: "20px"
  panel: "24px"
  secciones: "28px"
typography:
  body:
    fontFamily: 'Inter, "Segoe UI", Arial, sans-serif'
    fontSize: "16px"
  display:
    fontFamily: 'Inter, "Segoe UI", Arial, sans-serif'
    fontSize: "clamp(34px, 3.2vw, 53px)"
    lineHeight: 1.15
    letterSpacing: "-0.045em"
components:
  button-primary:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.fondo}"
    rounded: "{rounded.accion}"
    padding: "13px 17px"
  badge-scheduled:
    backgroundColor: "{colors.azul-suave}"
    textColor: "{colors.programada}"
    rounded: "{rounded.campo}"
    padding: "4px 9px"
  badge-administered:
    backgroundColor: "{colors.administrada-fondo}"
    textColor: "{colors.administrada-texto}"
    rounded: "{rounded.campo}"
  badge-pending:
    backgroundColor: "{colors.pendiente-fondo}"
    textColor: "{colors.pendiente-texto}"
    rounded: "{rounded.campo}"
---

# Diseño de VetLuna

## Overview

La interfaz da prioridad a las tareas del expediente. Cada pantalla tiene un título directo. El resumen reúne los próximos cuidados, los tratamientos activos y las últimas administraciones de la mascota seleccionada.

## Colors

- Usa blanco para el lienzo y las superficies. Reserva el azul oscuro para títulos y acciones principales, y el azul suave para la navegación activa y los avisos.
- Usa el gris azulado para fechas, metadatos y texto secundario. Los separadores de 1 px organizan el contenido, y el borde de campo ayuda a localizar los controles.
- Conserva el texto de los estados junto con su color. Próximo usa azul, Realizado y Registrada usan verde, Pendiente usa gris y Vencido usa ámbar.
- En shadcn/ui, usa `bg-primary text-primary-foreground` para la acción principal, `bg-secondary text-secondary-foreground` para la selección, `text-muted-foreground` para metadatos y `border-border` para divisiones. `ring-ring` toma el azul del foco existente.

## Typography

Usa la misma pila tipográfica para títulos, cuerpo y controles. El cuerpo parte de 16 px. Los títulos de sección van de 21 a 29 px y el título principal se reduce a 29 px en móvil. Deja que el peso y el tamaño indiquen la jerarquía.

## Layout

- En escritorio, usa la barra lateral y separa agenda y tratamiento con una línea vertical.
- Entre 761 y 1100 px, conserva las dos columnas. Cuando la fila de agenda queda estrecha, coloca el estado debajo del nombre.
- Hasta 760 px, usa una columna, un encabezado compacto y navegación inferior con espacio para el área segura. El próximo cuidado puede ocupar el ancho completo.

## Elevation & Depth

Separa superficies con líneas y fondos planos. Los diálogos usan un fondo oscurecido que indica que la interacción está dentro del diálogo.

## Shapes

El radio base del preset es 8 px. Mantén los radios existentes de 5 px en campos y etiquetas, 6 px en acciones y 12 px en diálogos del expediente. La foto de Luna se presenta en un círculo.

## Components

- VetLuna usa `Button` para acciones, `Input` para formularios, `Badge` para estados, `Sidebar` para la navegación de escritorio, `Separator` para la división del perfil y `Dialog` para el menú móvil, los detalles, los formularios y las confirmaciones. Los ajustes de estas pantallas están en [controls.css](../src/features/vetluna/controls.css).
- Conserva los SVG de VetLuna en las pantallas existentes. Los componentes nuevos de shadcn/ui se generan con Lucide.
- Añade componentes según los necesite cada flujo con `npx shadcn@4.23.1 add <componente>`. La configuración de Radix y Vega está en [components.json](../components.json). Los componentes se copian a `src/components/ui`.
- El preset reutilizable está en [public/r/vetluna.json](../public/r/vetluna.json). Desde otro proyecto Next.js con Tailwind v4, usa la URL servida por VetLuna, por ejemplo durante el desarrollo:

  ```sh
  npx shadcn@4.23.1 init --base radix --template next --preset "http://localhost:3000/r/vetluna.json"
  ```

- Si se aprueba un cambio de paleta, actualiza el preset y sus variables correspondientes en [globals.css](../src/app/globals.css). Registra aquí los cambios de los colores compartidos.

## Do's and Don'ts

- Agrupa contenido con encabezados, espacio y separadores.
- Mantén superficies de color sólido y usa iconos SVG para acciones o navegación.
- Evita tarjetas anidadas, degradados, emojis y etiquetas decorativas encima del título principal.
