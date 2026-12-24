import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { Company } from '@/core/models/company.model';
import { CompanyService } from '@/core/services/company.service';
import { CompaniesActions } from './actions/companies.actions';
import { CompaniesEffects } from './effects/companies.effects';
import { companiesAdapter, companiesReducer, initialState } from './reducers/companies.reducer';
import { selectActiveCompanies } from './selectors/companies.selectors';

const active = { id: 1, companyName: 'Uno', recordState: 'active' } as Company;
const inactive = { id: 2, companyName: 'Dos', recordState: 'inactive' } as Company;

const loaded = {
    ...initialState,
    companies: companiesAdapter.setAll([active, inactive], initialState.companies),
    selectedCompany: active
};

describe('Estado de la compañía en el store', () => {
    it('inactivar conserva la fila y el detalle con estado inactivo', () => {
        const state = companiesReducer(loaded, CompaniesActions.deactivateCompanySuccess({ id: 1 }));

        expect(state.companies.entities[1]?.recordState).toBe('inactive');
        expect(state.selectedCompany?.recordState).toBe('inactive');
        expect(state.companies.ids).toEqual([1, 2]);
    });

    it('reactivar deja la compañía activa', () => {
        const state = companiesReducer(loaded, CompaniesActions.activateCompanySuccess({ id: 2 }));

        expect(state.companies.entities[2]?.recordState).toBe('active');
        expect(state.selectedCompany).toEqual(active);
    });

    it('selectActiveCompanies excluye las inactivas', () => {
        expect(selectActiveCompanies.projector([active, inactive])).toEqual([active]);
    });

    describe('effects', () => {
        let actions$: Observable<Action>;
        const service = { deactivateCompany: jest.fn(), activateCompany: jest.fn() };
        const messages = { add: jest.fn() };

        function effects(): CompaniesEffects {
            TestBed.configureTestingModule({
                providers: [
                    CompaniesEffects,
                    provideMockActions(() => actions$),
                    { provide: CompanyService, useValue: service },
                    { provide: MessageService, useValue: messages },
                    { provide: Router, useValue: { navigate: jest.fn() } }
                ]
            });

            return TestBed.inject(CompaniesEffects);
        }

        beforeEach(() => jest.clearAllMocks());

        it('inactiva por el servicio', async () => {
            service.deactivateCompany.mockReturnValue(of(null));
            actions$ = of(CompaniesActions.deactivateCompany({ id: 1 }));

            const action = await firstValueFrom(effects().deactivateCompany$);

            expect(action).toEqual(CompaniesActions.deactivateCompanySuccess({ id: 1 }));
            expect(service.deactivateCompany).toHaveBeenCalledWith(1);
        });

        it('reactiva por el servicio', async () => {
            service.activateCompany.mockReturnValue(of(null));
            actions$ = of(CompaniesActions.activateCompany({ id: 2 }));

            const action = await firstValueFrom(effects().activateCompany$);

            expect(action).toEqual(CompaniesActions.activateCompanySuccess({ id: 2 }));
        });

        it('propaga el mensaje del servidor cuando la compañía ya está inactiva', async () => {
            service.deactivateCompany.mockReturnValue(
                throwError(
                    () => new HttpErrorResponse({ status: 409, error: { error: { message: 'La empresa ya está desactivada' } } })
                )
            );
            actions$ = of(CompaniesActions.deactivateCompany({ id: 1 }));

            const action = await firstValueFrom(effects().deactivateCompany$);

            expect(action).toEqual(CompaniesActions.deactivateCompanyFailure({ error: 'La empresa ya está desactivada' }));
        });

        it.each([
            [CompaniesActions.deactivateCompanySuccess({ id: 1 }), 'Compañía inactivada correctamente'],
            [CompaniesActions.activateCompanySuccess({ id: 1 }), 'Compañía reactivada correctamente']
        ])('avisa el éxito de %s', async (success, detail) => {
            actions$ = of(success);

            await firstValueFrom(effects().statusChangeSuccess$);

            expect(messages.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success', detail }));
        });
    });
});
