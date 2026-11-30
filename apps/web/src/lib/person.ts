/** Iniciales para el avatar sin foto: "Juan Quispe" -> "JQ". (Módulo normal: sirve en servidor y cliente.) */
export const initials = (person: { firstName: string; lastName: string }) =>
  `${person.firstName[0] ?? ''}${person.lastName[0] ?? ''}`.toUpperCase();
