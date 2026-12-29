export interface Licence {
    id: number;
    licences: string; // Tipo de licencia (standard, premium, system_admin, etc.)
    amountCop: number; // Precio mensual exacto en COP
    currency: string; // Moneda (USD, COP, etc.)
    amountUsd: number; // Solo equivalente de referencia: no se cobra ni se edita
    exchangeRate: number; // Tasa de cambio
}
