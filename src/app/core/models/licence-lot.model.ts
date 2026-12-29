// Valores que acepta ms-admin (VALID_PROFILES). Ojo: el ejemplo de la tarea decía "administrator", pero el backend valida "system_admin"
export type LicenceProfile = 'system_admin' | 'premium' | 'standard';

// Sin `currency` ms-admin asume USD: la consola siempre envía COP junto al monto
export type LotCurrency = 'COP' | 'USD';

export type LicenceLotStatus = 'active' | 'expiring' | 'grace_period' | 'expired';

export interface PaymentTypeCatalog {
    id: number;
    name: string;
    displayName: string;
    allowsAutoRenewal: boolean;
    country: string | null;
}

export interface PeriodCatalog {
    id: number;
    name: string;
    displayName: string;
    durationDays: number;
    discountPct: number;
}

export interface PaymentTypeRef {
    id: number;
    displayName: string;
}

export interface PeriodRef {
    id: number;
    displayName: string;
    durationDays: number;
}

export interface LicenceExpiryAlert {
    alertType: string; // "30_days" | "15_days" | "8_days"
    notifiedAt: string;
}

export interface LicenceLot {
    id: number;
    roleTypeProfile: LicenceProfile;
    userCount: number;
    startDate: string; // "2026-09-01"
    endDate: string;
    daysRemaining: number;
    status: LicenceLotStatus;
    paymentType: PaymentTypeRef;
    period: PeriodRef;
    scheduledMigrationTo: PaymentTypeRef | null;
    activatedByUserId: number | null;
    activationNotes: string | null;
    alertsSent: LicenceExpiryAlert[];
}

export interface ProfileSummary {
    profile: LicenceProfile;
    totalLicences: number;
    inUse: number;
}

export interface LicenceLotList {
    profileSummary: ProfileSummary[];
    lots: LicenceLot[];
}

export interface CreateLicenceLotDto {
    roleTypeProfile: LicenceProfile;
    userCount: number;
    paymentTypeCatalogId: number;
    periodCatalogId: number;
    startDate: string;
    endDate: string | null; // null: el backend lo calcula con la duración del periodo
    amountCharged: number | null; // en `currency`; con monto > 0 se genera una factura
    currency: LotCurrency;
    paymentReference: string | null;
    activationNotes: string | null;
}

export interface CreatedLicenceLot {
    id: number;
    roleTypeProfile: LicenceProfile;
    userCount: number;
    startDate: string;
    endDate: string;
    status: LicenceLotStatus;
    paymentType: PaymentTypeRef;
    period: PeriodRef;
}

export interface AddLicencesDto {
    roleTypeProfile: LicenceProfile;
    quantityToAdd: number;
    paymentTypeCatalogId: number;
    periodCatalogId: number;
    amountCharged: number | null;
    currency: LotCurrency;
    paymentReference: string | null;
}

export type AddLicencesAction = 'merged' | 'new_lot';

/** `merged`: trae previous/newUserCount y proratedAmount. `new_lot`: trae userCount, startDate y reason. */
export interface AddLicencesResult {
    action: AddLicencesAction;
    lotId: number;
    endDate: string;
    previousUserCount?: number;
    newUserCount?: number;
    proratedAmount?: number;
    currency?: string;
    userCount?: number;
    startDate?: string;
    reason?: string;
}

/** Campos mínimos de un lote para poder extenderlo (los comparten el listado F01 y el panel F06). */
export type ExtendableLot = Pick<LicenceLot, 'id' | 'roleTypeProfile' | 'userCount' | 'endDate' | 'status'>;

export interface ExtendLicenceLotDto {
    periodCatalogId: number;
    amountCharged: number | null;
    currency: LotCurrency;
    paymentReference: string | null;
}

export type RenewalType = 'early' | 'reactivation';

export interface ExtendLicenceLotResult {
    lotId: number;
    previousEndDate: string;
    newEndDate: string;
    renewalType: RenewalType;
}

export interface ScheduleMigrationDto {
    newPaymentTypeCatalogId: number;
}

export interface ScheduleMigrationResult {
    lotId: number;
    currentPaymentType: PaymentTypeRef;
    scheduledMigrationTo: PaymentTypeRef;
    effectiveAt: string;
}

export interface GeneratePseLinkDto {
    roleTypeProfile: LicenceProfile;
    userCount: number;
    periodCatalogId: number;
}

export interface PseCheckoutResult {
    paymentUrl: string;
    preferenceId: string;
    totalAmount: number;
    currency?: string;
    discountApplied: number;
    period: PeriodRef;
}

/** Fila del panel cross-empresa de vencimientos (F06). */
export interface ExpiringLot {
    companyId: number;
    companyName: string;
    lotId: number;
    roleTypeProfile: LicenceProfile;
    userCount: number;
    endDate: string;
    daysRemaining: number;
    status: LicenceLotStatus;
    paymentType: PaymentTypeRef;
}

/** Valores de `LicenceLotEventTypeEnum` de ms-admin. */
export type LicenceLotEventType = 'creation' | 'addition' | 'extension' | 'migration';

/** Movimiento del historial de un lote (del más antiguo al más reciente). */
export interface LicenceLotMovement {
    id: number;
    eventType: LicenceLotEventType | string;
    quantityAdded: number | null;
    paymentType: PaymentTypeRef | null;
    amountCharged: number | null;
    currency?: string | null; // los movimientos antiguos no la traen: son USD
    paymentReference: string | null;
    activatedBy: string | null;
    eventDate: string; // "2026-10-07T10:21:00", hora local sin zona
}
