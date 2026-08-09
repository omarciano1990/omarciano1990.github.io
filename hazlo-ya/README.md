# hazlo ya!!

Página personal de práctica de tatuaje: subes una imagen de referencia y te devuelve **3 prácticas de dibujo a lápiz o pluma**, **1 práctica en piel sintética con máquina Pen**, una **rutina cronometrada** de trazos, líneas y sombras, y una **frase motivadora distinta cada vez**.

En línea: https://omarciano1990.github.io/hazlo-ya/

## Cómo usarla localmente

```bash
git clone https://github.com/omarciano1990/omarciano1990.github.io.git
cd omarciano1990.github.io/hazlo-ya
python3 -m http.server 8000
```

Luego abre http://localhost:8000 (también funciona abriendo `index.html` con doble clic).

## Qué hace

- **Análisis de la referencia en el navegador**: la imagen se dibuja en un `<canvas>` y se miden brillo, contraste, saturación, masas de negro y densidad de bordes. De ahí salen las etiquetas ("muy detallada", "alto contraste", "masas sólidas de negro", …). La imagen **nunca se sube a ningún servidor**.
- **3 prácticas a lápiz/pluma**: una de línea, una de sombra y una de forma, elegidas según lo que pide la referencia (líneas largas, peso de línea, whip shading, dotwork, negros sólidos, escala de valores, encaje en el cuerpo…). Cada una trae herramienta, pasos y meta.
- **1 práctica en piel sintética con máquina Pen**: tipo de cartucho de línea y sombra, voltaje, stroke, salida de aguja, ángulo, secuencia de trabajo y autoevaluación, adaptados a la referencia y al nivel elegido.
- **Rutina de sesión** de 30, 60 o 90 minutos repartida en calentamiento, líneas, formas, sombras, piel sintética y revisión, con casillas y barra de avance. La sesión completa (referencia, ajustes, prácticas elegidas y avance) se guarda en `localStorage`, así que al recargar la página sigues donde ibas.
- **Frases motivadoras**: cambian al generar, al marcar un bloque y con el botón "otra frase".

## Archivos

| Archivo | Descripción |
| --- | --- |
| `index.html` | Estructura de la página |
| `styles.css` | Estética de estudio de tatuaje (negro, rojo tinta, dorado) |
| `app.js` | Análisis de imagen, catálogo de prácticas, rutina y frases |
