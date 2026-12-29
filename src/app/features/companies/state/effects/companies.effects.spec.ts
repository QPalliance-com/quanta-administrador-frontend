import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { Observable, firstValueFrom, of, throwError, toArray } from 'rxjs';
import { CompanyRequest } from '@/core/models/company.model';
import { CompanyService } from '@/core/services/company.service';
import { CompaniesActions, CompanyFieldErrorField } from '../actions/companies.actions';
import { CompaniesEffects } from './companies.effects';

const company = { companyName: 'Acme' } as CompanyRequest;

function rejection(status: number, code: string, message: string): HttpErrorResponse {
    return new HttpErrorResponse({ status, error: { error: { status, code, message, path: '/companies' } } });
}

describe('CompaniesEffects: errores al guardar', () => {
    let actions$: Observable<Action>;
    const service = { createCompany: jest.fn(), updateCompany: jest.fn() };

    beforeEach(() => {
        jest.clearAllMocks();
        TestBed.configureTestingModule({
            providers: [
                CompaniesEffects,
                provideMockActions(() => actions$),
                { provide: CompanyService, useValue: service },
                { provide: MessageService, useValue: { add: jest.fn() } },
                { provide: Router, useValue: { navigate: jest.fn() } }
            ]
        });
    });

    function failureOnCreate(error: HttpErrorResponse): Promise<Action[]> {
        service.createCompany.mockReturnValue(throwError(() => error));
        actions$ = of(CompaniesActions.createCompany({ company }));

        return firstValueFrom(TestBed.inject(CompaniesEffects).createCompany$.pipe(toArray()));
    }

    function failureOnUpdate(error: HttpErrorResponse): Promise<Action[]> {
        service.updateCompany.mockReturnValue(throwError(() => error));
        actions$ = of(CompaniesActions.updateCompany({ company }));

        return firstValueFrom(TestBed.inject(CompaniesEffects).updateCompany$.pipe(toArray()));
    }

    it.each<[number, string, CompanyFieldErrorField]>([
        [409, 'APPLICATION - 03', 'tenantSlug'],
        [422, 'APPLICATION - 105', 'tenantSlug'],
        [422, 'APPLICATION - 60', 'identificationType'],
        [422, 'APPLICATION - 61', 'verificationDigit'],
        [422, 'APPLICATION - 62', 'numberIdentification']
    ])('%s %s se asocia al campo %s', async (status, code, field) => {
        const actions = await failureOnCreate(rejection(status, code, 'Mensaje del servidor'));

        expect(actions).toEqual([
            CompaniesActions.createCompanyFailure({ error: 'Mensaje del servidor' }),
            CompaniesActions.setFieldError({ field, message: 'Mensaje del servidor' })
        ]);
    });

    it('en la actualización asocia el 422 · 105 al identificador', async () => {
        const actions = await failureOnUpdate(rejection(422, 'APPLICATION - 105', 'Identificador fijo'));

        expect(actions).toContainEqual(CompaniesActions.setFieldError({ field: 'tenantSlug', message: 'Identificador fijo' }));
    });

    it('un error sin campo asociado solo informa el mensaje del servidor', async () => {
        const actions = await failureOnCreate(rejection(400, 'VALIDATION_ERROR', 'Ingresa un correo válido.'));

        expect(actions).toEqual([CompaniesActions.createCompanyFailure({ error: 'Ingresa un correo válido.' })]);
    });

    it('sin cuerpo de error usa el mensaje HTTP', async () => {
        const error = new HttpErrorResponse({ status: 0 });

        const actions = await failureOnCreate(error);

        expect(actions).toEqual([CompaniesActions.createCompanyFailure({ error: error.message })]);
    });
});
