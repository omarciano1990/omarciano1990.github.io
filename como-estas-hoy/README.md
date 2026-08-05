# ¿Cómo estás hoy?

Página web con un robot virtual cuyos ojos y color cambian según tu estado de ánimo, con registro de carga de trabajo y recordatorio de pendientes.

## Cómo usarla localmente

Opción 1 — un solo archivo (sin instalar nada):

Abre `como-estas-hoy.html` con doble clic en Chrome o Edge.

Opción 2 — servidor local (recomendado, la ventana flotante requiere Chrome/Edge):

```bash
git clone https://github.com/omarciano1990/omarciano1990.github.io.git
cd omarciano1990.github.io/como-estas-hoy
python3 -m http.server 8000
```

Luego abre http://localhost:8000 en el navegador.

En línea: https://omarciano1990.github.io/como-estas-hoy/

## Qué hace

- **Estados de ánimo** (cambian los ojos, el color y el mensaje del robot): feliz (rosa), enfermo (verde), estresado (naranja), desanimado (amarillo), triste (azul), enojado (rojo), nervioso (morado).
- **Carga de trabajo**: control de 0 a 100 % con un consejo del robot según el nivel.
- **Pendientes con hora**: al llegar la hora el robot avisa con un aviso a pantalla completa y un sonido. El pendiente solo se elimina de la lista de activos después de dar **"¡Chócalas!"** y luego **"Completado"**; también se puede posponer 5 minutos.
- **Ventana flotante**: el botón "Ventana flotante" (o minimizar / cambiar de pestaña) abre una ventanita siempre visible con los ojos del robot, que parpadean cuando hay un pendiente vencido. Usa la API Document Picture-in-Picture (Chrome/Edge).

Los datos (ánimo, carga y pendientes) se guardan en el `localStorage` del navegador.

## Archivos

| Archivo | Descripción |
| --- | --- |
| `index.html` | Estructura de la página |
| `styles.css` | Estilos y animaciones de los ojos por estado de ánimo |
| `app.js` | Lógica de ánimos, carga, pendientes, alarma y ventana flotante |
| `como-estas-hoy.html` | Versión de un solo archivo (HTML + CSS + JS incrustados) |
