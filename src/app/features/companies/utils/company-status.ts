import { Company, isInactiveCompany } from '@/core/models/company.model';

export type CompanyStatusFilter = 'all' | 'active' | 'inactive';

export type CompanyRow = Company & { statusLabel: 'Activa' | 'Inactiva' };

export const COMPANY_STATUS_FILTERS: { label: string; value: CompanyStatusFilter }[] = [
    { label: 'Todas', value: 'all' },
    { label: 'Activas', value: 'active' },
    { label: 'Inactivas', value: 'inactive' }
];

export function toCompanyRows(companies: Company[], filter: CompanyStatusFilter): CompanyRow[] {
    return companies.filter((company) => matchesStatus(company, filter)).map(toCompanyRow);
}

function matchesStatus(company: Company, filter: CompanyStatusFilter): boolean {
    return filter === 'all' || isInactiveCompany(company) === (filter === 'inactive');
}

function toCompanyRow(company: Company): CompanyRow {
    return { ...company, statusLabel: isInactiveCompany(company) ? 'Inactiva' : 'Activa' };
}
