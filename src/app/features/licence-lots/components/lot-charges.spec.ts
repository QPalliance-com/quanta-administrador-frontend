import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Actions } from '@ngrx/effects';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { ConfirmationService } from 'primeng/api';
import { NEVER } from 'rxjs';
import { selectAllLicences } from '@/features/settings/state/selectors/licences.selectors';
import { selectPaymentTypes, selectPeriods } from '../state/selectors/catalogs.selectors';
import { selectAllLicenceLots, selectLicenceLotsSaving, selectPseCheckout, selectPseLoading } from '../state/selectors/licence-lots.selectors';
import { AddLicencesDrawerComponent } from './add-licences-drawer/add-licences-drawer';
import { ExtendLotDialogComponent } from './extend-lot-dialog/extend-lot-dialog';
import { LotActivationDrawerComponent } from './lot-activation-drawer/lot-activation-drawer';
import { PseLinkDrawerComponent } from './pse-link-drawer/pse-link-drawer';

const plans = [
    { id: 1, licences: 'premium', amountCop: 300000, currency: 'COP', amountUsd: 75, exchangeRate: 0.00025 },
    { id: 2, licences: 'standard', amountCop: 60000, currency: 'COP', amountUsd: 15, exchangeRate: 0.00025 }
];
const periods = [{ id: 1, name: 'monthly', displayName: 'Mensual', durationDays: 30, discountPct: 0 }];

describe('cobros de lotes en COP', () => {
    let dispatch: jest.SpyInstance;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideMockStore({
                    selectors: [
                        { selector: selectAllLicences, value: plans },
                        { selector: selectPeriods, value: periods },
                        { selector: selectPaymentTypes, value: [] },
                        { selector: selectAllLicenceLots, value: [] },
                        { selector: selectLicenceLotsSaving, value: false },
                        { selector: selectPseCheckout, value: null },
                        { selector: selectPseLoading, value: false }
                    ]
                }),
                { provide: Actions, useValue: NEVER },
                { provide: ChangeDetectorRef, useValue: { markForCheck: () => undefined } },
                { provide: ConfirmationService, useValue: { confirm: ({ accept }: { accept: () => void }) => accept() } }
            ]
        });
        dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');
    });

    const create = <T>(type: new () => T): T => TestBed.runInInjectionContext(() => new type());
    const payload = () => dispatch.mock.calls.at(-1)![0].payload;

    it('activación: calcula en COP y envía currency COP', () => {
        const component = create(LotActivationDrawerComponent);
        component.form.patchValue({ roleTypeProfile: 'premium', userCount: 2, paymentTypeCatalogId: 1, periodCatalogId: 1 });
        component.submit();

        expect(payload()).toMatchObject({ amountCharged: 600000, currency: 'COP' });
    });

    it('activación de cortesía: no envía cobro aunque se haya digitado un monto', () => {
        const component = create(LotActivationDrawerComponent);
        component.form.get('amountCharged')!.setValue(500);
        component.form.get('amountCharged')!.markAsDirty();
        component.form.patchValue({ roleTypeProfile: 'system_admin', userCount: 1, paymentTypeCatalogId: 1, periodCatalogId: 1 });

        expect(component.form.value.amountCharged).toBeNull();
        component.submit();
        expect(payload().amountCharged).toBeNull();
    });

    it('agregar: calcula en COP y la cortesía va sin cobro', () => {
        const component = create(AddLicencesDrawerComponent);
        component.form.patchValue({ roleTypeProfile: 'standard', quantityToAdd: 3, paymentTypeCatalogId: 1, periodCatalogId: 1 });
        component.submit();
        expect(payload()).toMatchObject({ amountCharged: 180000, currency: 'COP' });

        component.form.patchValue({ roleTypeProfile: 'system_admin' });
        component.submit();
        expect(payload().amountCharged).toBeNull();
    });

    it('extender: calcula en COP y la cortesía va sin cobro', () => {
        const component = create(ExtendLotDialogComponent);
        const lot = { id: 9, roleTypeProfile: 'premium' as const, userCount: 2, endDate: '2027-01-31', status: 'active' as const };
        component.lot = lot;
        component.form.patchValue({ periodCatalogId: 1 });
        component.submit();
        expect(payload()).toMatchObject({ amountCharged: 600000, currency: 'COP' });

        component.lot = { ...lot, roleTypeProfile: 'system_admin' };
        component.form.patchValue({ periodCatalogId: 1 });
        component.submit();
        expect(payload().amountCharged).toBeNull();
    });

    it('PSE: estima en COP', () => {
        const component = create(PseLinkDrawerComponent);
        component.form.patchValue({ roleTypeProfile: 'premium', userCount: 2, periodCatalogId: 1 });

        expect(component.estimatedAmountCop).toBe(600000);
    });
});
