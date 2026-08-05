# ¿Cómo estás hoy?

Consola estilo NERV (Evangelion) donde la cabeza del EVA-01 refleja tu estado de ánimo, con registro de carga de trabajo y recordatorio de pendientes.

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

- **Estados de ánimo** (cambian las rendijas de los ojos del EVA, el color y el mensaje): feliz (rosa), enfermo (verde), estresado (naranja), desanimado (amarillo), triste (azul), enojado (rojo), nervioso (morado).
- **Carga de trabajo** ("tasa de sincronización"): control de 0 a 100 % con un consejo según el nivel.
- **Pendientes con hora**: al llegar la hora salta la alarma 警告 a pantalla completa con sonido. El pendiente solo se elimina de la lista de activos después de dar **"Sincronizar"** (chócalas) y luego **"Misión cumplida"**; también se puede posponer 5 minutos.
- **Ventana flotante**: el botón "Monitor auxiliar" (o minimizar / cambiar de pestaña) abre una ventanita siempre visible con la cabeza del EVA-01, cuyos ojos parpadean cuando hay un pendiente vencido. Usa la API Document Picture-in-Picture (Chrome/Edge).

Los datos (ánimo, carga y pendientes) se guardan en el `localStorage` del navegador.

## Archivos

| Archivo | Descripción |
| --- | --- |
| `index.html` | Estructura de la página |
| `styles.css` | Estética NERV y geometría del EVA-01 por estado de ánimo |
| `app.js` | Lógica de ánimos, carga, pendientes, alarma y monitor auxiliar |
| `como-estas-hoy.html` | Versión de un solo archivo (HTML + CSS + JS incrustados) |
