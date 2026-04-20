Madden-style QB Decision Simulator

Cómo usar
- Abre `index.html` en un navegador moderno (Chrome, Edge, Safari).
- Selecciona una jugada del menú.
- Presiona "Start Play" o la barra espacio para iniciar.
- Haz click en un receptor durante la jugada para lanzar. Se medirá el tiempo hasta el lanzamiento y se evaluará si fue la mejor opción.

Notas técnicas
- Implementado en módulos ES6: `defense.js`, `plays.js`, `renderer.js`, `audio.js`, `main.js`.
-- Audio de "Set hut" usa `SpeechSynthesis`. El simulador intentará cargar dos archivos locales en `audio/`:
	- `pass_play_call.mp3` (se reproducirá al inicio de la jugada)
	- `motivational_rock_music.mp3` (música de fondo en bucle)
	Si no existieran, el simulador usa SpeechSynthesis y un oscilador como fallback.
-- Lógica de evaluación usa una heurística combinada (separación/espacio) y se persistirán estadísticas en `localStorage` (clave `madden_qb_stats_v1`).

-Posibles mejoras
- Añadir mejores rutas y animaciones curvas.
- Usar sprites y mejor UI.
- Añadir probabilidades estadísticamente modeladas.
