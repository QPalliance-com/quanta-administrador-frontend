import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Company, CompanyRequest } from '@/core/models/company.model';

export type CompanyFieldErrorField = 'identificationType' | 'verificationDigit' | 'numberIdentification' | 'tenantSlug';

export const CompaniesActions = createActionGroup({
    source: 'Companies',
    events: {
        'Load Companies': emptyProps(),
        'Load Companies Success': props<{ companies: Company[] }>(),
        'Load Companies Failure': props<{ error: string }>(),

        'Load Company': props<{ id: number }>(),
        'Load Company Success': props<{ company: Company }>(),
        'Load Company Failure': props<{ error: string }>(),

        'Create Company': props<{ company: CompanyRequest }>(),
        'Create Company Success': props<{ company: Company }>(),
        'Create Company Failure': props<{ error: string }>(),

        'Update Company': props<{ company: CompanyRequest }>(),
        'Update Company Success': props<{ company: Company }>(),
        'Update Company Failure': props<{ error: string }>(),

        'Deactivate Company': props<{ id: number }>(),
        'Deactivate Company Success': props<{ id: number }>(),
        'Deactivate Company Failure': props<{ error: string }>(),

        'Activate Company': props<{ id: number }>(),
        'Activate Company Success': props<{ id: number }>(),
        'Activate Company Failure': props<{ error: string }>(),

        'Set Field Error': props<{ field: CompanyFieldErrorField; message: string }>(),

        'Clear Selected Company': emptyProps(),
        'Clear Error': emptyProps()
    }
});
