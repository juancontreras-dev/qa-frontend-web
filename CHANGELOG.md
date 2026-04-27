# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y este proyecto adhiere a [Versionamiento Semántico](https://semver.org/lang/es/).

## [No publicado]

### Agregado
- Se instaló `@seguros-bolivar/ui-bundle@1.0.7` como dependencia del frontend desde JFrog Artifactory
- Se integró el CSS y Web Components del Design System Seguros Bolívar directamente desde el paquete npm (reemplazando la referencia CDN anterior)

### Cambiado
- Se refactorizó el componente `AgentSelector` de checkboxes a cards interactivas con badges `sb-ui-card__badge` del Design System, incluyendo iconos FontAwesome, descripciones por agente y estados visuales de selección
- Se rediseñó el componente `Layout` con header corporativo sticky (fondo verde primario D400, acento amarillo secundario, logo, navegación con iconos) y footer completo (fondo oscuro D400, columnas de navegación, agentes, copyright Seguros Bolívar)
- Se cambió el color del header de `--sb-ui-color-primary-D400` a `--sb-ui-color-primary-base` (#009056)
- Se reemplazó el ícono del header por la imagen de segurosbolivar.com con fallback a ícono FontAwesome
- Se elevó el mensaje de alerta "Sin agentes seleccionados" a una card `sb-ui-card--outlined` con ícono de advertencia, título y descripción detallada, además de un alert a nivel de página en `AnalysisPage`
- Se cambió la selección por defecto de agentes de "todos" a solo "Hallazgos Frontend"
- Se movió el aviso "Sin agentes seleccionados" de `AgentSelector` a `AnalysisPage`, posicionándolo justo después del campo de URL y antes del selector de agentes
- Se migraron todos los botones de clases `sb-ui-btn` a `sb-ui-button` de la librería `@seguros-bolivar/ui-bundle`, con variantes `--fill`, `--icon-left`, `--loading` e iconos FontAwesome en `AnalysisPage` y `ReportPage`
