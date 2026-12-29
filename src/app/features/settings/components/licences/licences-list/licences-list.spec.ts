import { TestBed } from '@angular/core/testing';
import { Actions } from '@ngrx/effects';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { firstValueFrom, NEVER } from 'rxjs';
import { LicencesActions } from '../../../state/actions/licences.actions';
import { licencesAdapter, licencesReducer, initialState } from '../../../state/reducers/licences.reducer';
import { selectAllLicences } from '../../../state/selectors/licences.selectors';
import { LicencesListComponent } from './licences-list';

const premium = { id: 1, licences: 'premium', amountCop: 300000, currency: 'COP', amountUsd: 75, exchangeRate: 0.00025 };
const operativo = { ...premium, id: 2, licences: 'standard', amountCop: 60000 };
const courtesy = { ...premium, id: 3, licences: 'system_admin', amountCop: 0 };

describe('precios de licencias', () => {
    let component: LicencesListComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideMockStore({ selectors: [{ selector: selectAllLicences, value: [premium, operativo, courtesy] }] }),
                { provide: Actions, useValue: NEVER }
            ]
        });
        component = TestBed.runInInjectionContext(() => new LicencesListComponent());
        component.ngOnInit();
    });

    it('precarga el precio en COP, nunca el equivalente en USD', () => {
        component.selectedLicence = premium;
        component.openPriceDialog();

        expect(component.priceForm.value.amount).toBe(300000);
        expect(component.displayPriceDialog).toBe(true);
    });

    it('no permite editar la licencia de cortesía', () => {
        component.selectedLicence = courtesy;
        component.openPriceDialog();
        expect(component.displayPriceDialog).toBe(false);

        const dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');
        component.submitPrice();
        expect(dispatch).not.toHaveBeenCalled();
    });

    it('expone el nombre comercial y amountCop para filtrar, ordenar y exportar', async () => {
        const rows = await firstValueFrom(component.licences$);

        expect(rows.map((row) => row.typeName)).toEqual(['Premium', 'Operativo', 'Administrador']);
        expect(component.filterFields).toEqual(['typeName', 'amountCop', 'currency']);
        expect(component.cols.map((col) => col.field)).toEqual(['typeName', 'amountCop', 'currency']);
    });

    it('al guardar actualiza amountCop en el store', () => {
        const loaded = licencesReducer(initialState, LicencesActions.loadLicencesSuccess({ licences: [premium] }));
        const updated = licencesReducer(loaded, LicencesActions.updateLicencePriceSuccess({ id: 1, amount: 320000 }));

        expect(licencesAdapter.getSelectors().selectAll(updated.licences)[0]).toMatchObject({ amountCop: 320000, amountUsd: 75 });
    });
});
