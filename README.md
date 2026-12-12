# ESPA Matemáticas

Prototipo web responsive para practicar matemáticas de 3.º ESO. La unidad piloto es Polinomios; el orden del temario y sus explicaciones son provisionales hasta cotejarlos con el libro del departamento.

## Desarrollo local

Requiere Node.js y npm instalados.

```bash
npm install
npm run dev
```

También se puede abrir `Abrir aplicacion.cmd` en Windows.

## Publicación

El flujo de GitHub Actions compila la aplicación y publica el contenido de `dist` en GitHub Pages al actualizar `main`.

Pages aloja esta versión estática; no ejecuta el backend FastAPI antiguo. El progreso de demostración se guarda en el almacenamiento local del navegador y no se sincroniza entre dispositivos. No se deben introducir datos reales de alumnado.

La versión multiusuario descrita en `docs/ESPECIFICACION_TECNICA_MAESTRA_v1.md` requiere desplegar la API y su base de datos. Esta publicación no simula esas capacidades.
