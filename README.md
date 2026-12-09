# Demo: web y turnos para consultorio odontológico

Página de un consultorio ficticio (Clínica Dental Arenal, Pocitos) con reserva de turnos online. Es una demo de [Pexo](https://pexouy.com) para mostrarle a consultorios cómo puede verse su web con agenda propia.

- El paciente elige motivo (primera consulta, control, tratamiento o urgencia), profesional, día y horario, y deja sus datos.
- Al final ve cómo le llegan la confirmación y el recordatorio por WhatsApp.
- Lugar fijo para urgencias (9:00 y 18:00) y política de cancelación.
- El botón "Ver con otra marca" cambia colores, tipografía y nombre: el mismo sistema con la imagen de otro consultorio.

Es software a medida: en un proyecto real se adapta a cómo trabaja cada consultorio y lleva su marca. Acá los horarios libres se generan en el navegador; en producción salen de la agenda (como en la demo de turnos).

## Correr en local

Es HTML, CSS y JS sin dependencias:

```
npx serve .
```

## Deploy

Vercel, como sitio estático (sin build).
