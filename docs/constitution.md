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
5. **Datos del usuario sagrados**: nombres de clave fijos y predefinidos en la spec
   (prohibidas claves dinámicas por usuario), try/catch en localStorage, compatibilidad
   hacia atrás; ninguna prueba deja datos demo (se restaura el estado previo).
   *Enmienda (spec 004, 18/12/2026, aprobada por el usuario)*: el historial previo al
   registro/login no se cede a ninguna cuenta — todas arrancan en cero (RF-12); la
   clave antigua se conserva sin leer ni borrar. Esta excepción aplica solo a la
   migración de la spec 004.
   Verificable: localStorage del usuario intacto tras cada auditoría.
6. **Idioma**: identificadores, funciones y nombres de archivo en inglés; comentarios,
   interfaz y documentación en español.
