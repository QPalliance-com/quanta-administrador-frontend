import { Licence } from '@/core/models';
import {
    PROFILE_LABELS,
    PURCHASABLE_PROFILE_OPTIONS,
    formatMoney,
    fullPeriodAmountCop,
    monthlyPriceCop,
    profileName,
    proratedAmountCop,
    unitPriceCop
} from './licence-lot.utils';

const plan = (licences: string, amountCop: number): Licence => ({ id: 1, licences, amountCop, currency: 'COP', amountUsd: 75, exchangeRate: 0.00025 });
const plain = (value: string) => value.replace(/\s/g, ' ');

describe('licence lot utils', () => {
    it('nombra los tipos con la etiqueta comercial y deja el código si no lo conoce', () => {
        expect(PROFILE_LABELS).toEqual({ system_admin: 'Administrador', premium: 'Premium', standard: 'Operativo' });
        expect(profileName('standard')).toBe('Operativo');
        expect(profileName('otro')).toBe('otro');
    });

    it('solo vende Premium y Operativo', () => {
        expect(PURCHASABLE_PROFILE_OPTIONS.map((option) => option.value)).toEqual(['premium', 'standard']);
    });

    it('toma el precio mensual en COP, nunca el equivalente en USD', () => {
        const plans = [plan('premium', 300000), plan('standard', 60000), plan('system_admin', 0)];
        expect(monthlyPriceCop(plans, 'premium')).toBe(300000);
        expect(monthlyPriceCop(plans, 'standard')).toBe(60000);
        expect(monthlyPriceCop(plans, 'system_admin')).toBeNull();
        expect(monthlyPriceCop(plans, null)).toBeNull();
    });

    it('calcula en pesos enteros: mensual × (días / 30) × (1 − descuento)', () => {
        expect(unitPriceCop(300000, { durationDays: 30, discountPct: 0 })).toBe(300000);
        expect(unitPriceCop(60000, { durationDays: 365, discountPct: 10 })).toBe(657000);
        // Mitad exacta: redondea hacia arriba igual que HALF_UP del backend
        expect(unitPriceCop(15, { durationDays: 30, discountPct: 10 })).toBe(14);
        expect(proratedAmountCop(300000, 2, 10, 30)).toBe(200000);
        expect(fullPeriodAmountCop(60000, 3, 30)).toBe(180000);
    });

    it('formatea en la moneda indicada con formato es-CO', () => {
        expect(plain(formatMoney(300000, 'COP'))).toBe('$ 300.000');
        expect(plain(formatMoney(75, 'USD'))).toBe('US$ 75');
    });
});
