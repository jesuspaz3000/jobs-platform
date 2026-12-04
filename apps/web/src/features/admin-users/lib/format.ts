/** +51987654321 -> 987 654 321 */
export const phoneLabel = (phone: string) => phone.replace(/^\+51(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');

const DAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric' });

/** DD/MM/AAAA en hora de Perú (igual en el servidor y en el navegador). */
export const dayLabel = (iso: string) => DAY.format(new Date(iso));
