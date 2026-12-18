# Constitución — Diario de Estudio

Principios innegociables. Toda spec, plan y tarea debe cumplirlos.

1. **Stack**: solo `index.html`, `styles.css` y `app.js`. Sin dependencias, build ni
   módulos. Verificable: cero imports externos; abre con doble clic (`file://`).
2. **La spec manda**: nada se implementa sin RF en la spec activa. Cambio = spec →
   plan → tasks → código. Verificable: cada tarea de `tasks.md` cita su RF.
3. **Lógica pura separada**: los cálculos reciben `today` por parámetro, sin DOM, sin
   localStorage y sin `new Date()` en el cuerpo. Fechas solo vía `formatDateLocal`/
   `parseDateLocal`/`buildDateLocal`. Verificable: grep de `new Date()` fuera de helpers.
4. **Tests como puerta**: toda lógica nueva con test rojo→verde en `node --test`, sin
   paquetes. Verificable: suite completa en verde antes de marcar tarea `[x]`.
5. **Datos del usuario sagrados**: clave fija, try/catch en localStorage, compatibilidad
   hacia atrás; ninguna prueba deja datos demo (se restaura el estado previo).
   Verificable: localStorage del usuario intacto tras cada auditoría.
6. **Idioma**: identificadores, funciones y nombres de archivo en inglés; comentarios,
   interfaz y documentación en español.
