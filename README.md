# W’FRANC · Perfumería

Sitio estático para explorar el catálogo local de fragancias. Abre `index.html` en un navegador; no requiere instalación ni servidor.

## Contenido

- `index.html`, `styles.css`, `enhancements.css`, `mobile-polish.css`, `script.js`: catálogo de productos y precios al inicio, navegación visual por marca más abajo, fichas de lociones, búsqueda, filtros, orden, selección y pedido por WhatsApp. La vista móvil y las animaciones respetan la preferencia de movimiento reducido.
- `products.js` y `products.json`: 546 referencias extraídas del PDF. Cada `price` es el `basePrice` individual del catálogo más **25.000 COP**.
- `assets/products/`: imágenes de las referencias. Las variantes de tapa comparten la foto de su fragancia.
- `build_catalog.py`: permite regenerar los datos y las imágenes desde `1.1 PERFUMERÍA_.pdf` con Python, PyMuPDF y Pillow.

El PDF original permanece intacto y se excluye del repositorio público. Algunas páginas imprimen un precio anterior de $250.000 encima del precio vigente; el archivo generado toma el precio vigente visible. El catálogo indica que son réplicas 1.1 y que las imágenes son de referencia. La disponibilidad se confirma por WhatsApp al **310 203 5327**.

El catálogo aporta tamaño en ml para 23 referencias y tipo de fragancia para 462. No incluye notas aromáticas. La ficha muestra "No indicado en el catálogo" en los campos sin dato y permite consultar esa referencia directamente por WhatsApp.

Contacto público: WhatsApp **310 203 5327** y TikTok [@wfraganc](https://www.tiktok.com/@wfraganc).
