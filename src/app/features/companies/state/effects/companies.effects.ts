import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of, tap } from 'rxjs';
import { MessageService } from 'primeng/api';
import { CompanyService } from '@/core/services/company.service';
import { CompaniesActions, CompanyFieldErrorField } from '../actions/companies.actions';

const FIELD_BY_ERROR_CODE: Record<string, CompanyFieldErrorField> = {
    'APPLICATION - 03': 'tenantSlug',
    'APPLICATION - 105': 'tenantSlug',
    'APPLICATION - 60': 'identificationType',
    'APPLICATION - 61': 'verificationDigit',
    'APPLICATION - 62': 'numberIdentification'
};

function saveFailureActions(
    failure: typeof CompaniesActions.createCompanyFailure | typeof CompaniesActions.updateCompanyFailure,
    error: HttpErrorResponse
) {
    const message: string = error.error?.error?.message ?? error.message;
    const field = FIELD_BY_ERROR_CODE[error.error?.error?.code];

    return field
        ? of(failure({ error: message }), CompaniesActions.setFieldError({ field, message }))
        : of(failure({ error: message }));
}

function statusChangeError(error: HttpErrorResponse): string {
    return error.error?.error?.message ?? 'No se pudo cambiar el estado de la compañía';
}

@Injectable()
export class CompaniesEffects {
    private actions$ = inject(Actions);
    private companyService = inject(CompanyService);
    private messageService = inject(MessageService);
    private router = inject(Router);

    loadCompanies$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.loadCompanies),
            mergeMap(() =>
                this.companyService.loadCompanies().pipe(
                    map((response) =>
                        CompaniesActions.loadCompaniesSuccess({ companies: response.data })
                    ),
                    catchError((error) =>
                        of(CompaniesActions.loadCompaniesFailure({ error: error.message }))
                    )
                )
            )
        )
    );

    loadCompany$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.loadCompany),
            mergeMap(({ id }) =>
                this.companyService.loadCompanyById(id).pipe(
                    map((response) =>
                        CompaniesActions.loadCompanySuccess({ company: response.data })
                    ),
                    catchError((error) =>
                        of(CompaniesActions.loadCompanyFailure({ error: error.message }))
                    )
                )
            )
        )
    );

    createCompany$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.createCompany),
            mergeMap(({ company }) =>
                this.companyService.createCompany(company).pipe(
                    map((response) =>
                        CompaniesActions.createCompanySuccess({ company: response.data })
                    ),
                    catchError((error) => saveFailureActions(CompaniesActions.createCompanyFailure, error))
                )
            )
        )
    );

    createCompanySuccess$ = createEffect(
        () =>
            this.actions$.pipe(
                ofType(CompaniesActions.createCompanySuccess),
                tap(() => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Éxito',
                        detail: 'Compañía creada correctamente'
                    });
                    this.router.navigate(['/companies/list']);
                })
            ),
        { dispatch: false }
    );

    updateCompany$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.updateCompany),
            mergeMap(({ company }) =>
                this.companyService.updateCompany(company).pipe(
                    map((response) =>
                        CompaniesActions.updateCompanySuccess({ company: response.data })
                    ),
                    catchError((error) => saveFailureActions(CompaniesActions.updateCompanyFailure, error))
                )
            )
        )
    );

    updateCompanySuccess$ = createEffect(
        () =>
            this.actions$.pipe(
                ofType(CompaniesActions.updateCompanySuccess),
                tap(() => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Éxito',
                        detail: 'Compañía actualizada correctamente'
                    });
                })
            ),
        { dispatch: false }
    );

    deactivateCompany$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.deactivateCompany),
            mergeMap(({ id }) =>
                this.companyService.deactivateCompany(id).pipe(
                    map(() => CompaniesActions.deactivateCompanySuccess({ id })),
                    catchError((error) => of(CompaniesActions.deactivateCompanyFailure({ error: statusChangeError(error) })))
                )
            )
        )
    );

    activateCompany$ = createEffect(() =>
        this.actions$.pipe(
            ofType(CompaniesActions.activateCompany),
            mergeMap(({ id }) =>
                this.companyService.activateCompany(id).pipe(
                    map(() => CompaniesActions.activateCompanySuccess({ id })),
                    catchError((error) => of(CompaniesActions.activateCompanyFailure({ error: statusChangeError(error) })))
                )
            )
        )
    );

    statusChangeSuccess$ = createEffect(
        () =>
            this.actions$.pipe(
                ofType(CompaniesActions.deactivateCompanySuccess, CompaniesActions.activateCompanySuccess),
                tap(({ type }) => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Éxito',
                        detail:
                            type === CompaniesActions.deactivateCompanySuccess.type
                                ? 'Compañía inactivada correctamente'
                                : 'Compañía reactivada correctamente'
                    });
                })
            ),
        { dispatch: false }
    );

    failure$ = createEffect(
        () =>
            this.actions$.pipe(
                ofType(
                    CompaniesActions.loadCompaniesFailure,
                    CompaniesActions.loadCompanyFailure,
                    CompaniesActions.createCompanyFailure,
                    CompaniesActions.updateCompanyFailure,
                    CompaniesActions.deactivateCompanyFailure,
                    CompaniesActions.activateCompanyFailure
                ),
                tap(({ error }) => {
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail: error
                    });
                })
            ),
        { dispatch: false }
    );
}
