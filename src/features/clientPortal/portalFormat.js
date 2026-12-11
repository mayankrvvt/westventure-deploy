export const clientNumber = number => `CL-${String(number).padStart(4, "0")}`;
export const dateLabel = value => value ? new Date(value).toISOString().slice(0, 10) : "—";
export const cad = cents => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
