# Demo: web y turnos para consultorio odontológico

Página de un consultorio ficticio (Clínica Dental Arenal, Pocitos) con reserva de turnos online. Es una demo de [Pexo](https://pexouy.com) para mostrarle a consultorios cómo puede verse su web con agenda propia.

- El paciente elige motivo (primera consulta, control, tratamiento o urgencia), profesional, día y horario, y deja sus datos.
- Al final ve cómo le llegan la confirmación y el recordatorio por WhatsApp.
- Lugar fijo para urgencias (9:00 y 18:00) y política de cancelación.
- El botón "Ver con otra marca" cambia colores, tipografía y nombre: el mismo sistema con la imagen de otro consultorio.

Es software a medida: en un proyecto real se adapta a cómo trabaja cada consultorio y lleva su marca. Acá los horarios libres se generan en el navegador; en producción salen de la agenda (como en la demo de turnos).

## Panel del consultorio (`/panel`)

- Se entra como **Recepción** (ve las agendas de todos) o como cada odontólogo (solo sus consultas). No pide contraseña: es una demo.
- **Hoy:** próximo paciente con alertas (alergias, anticoagulantes), resumen del día y lista de turnos. Botones para marcar que llegó, que pasó y que terminó.
- **Agenda:** el día por profesional (recepción) o la semana (odontólogo), con los lugares de urgencia.
- **Pacientes:** búsqueda y ficha con próximo turno, control de 6 meses, tratamiento en cuotas, notas e historial.
- **Recordatorios:** quién confirmó por WhatsApp el turno de mañana y qué controles están vencidos.
- Las reservas hechas en la web aparecen en el panel como "Reservas nuevas". Todo se guarda en el navegador (`localStorage`); los turnos de ejemplo salen de `data.js`, que comparten la web y el panel.

## Correr en local

Es HTML, CSS y JS sin dependencias:

```
npx serve .
```

## Deploy

Vercel, como sitio estático (sin build).
