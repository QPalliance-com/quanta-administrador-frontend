import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { Confirmation, ConfirmationService, MenuItem } from 'primeng/api';
import { firstValueFrom } from 'rxjs';
import { Company } from '@/core/models';
import { selectAllCompanies, selectCompaniesLoading, selectSelectedCompany } from '../../state/selectors/companies.selectors';
import { CompaniesActions } from '../../state/actions/companies.actions';
import { CompanyListComponent } from './company-list';

const active = { id: 1, companyName: 'Uno', recordState: 'active' } as Company;
const inactive = { id: 2, companyName: 'Dos', recordState: 'inactive' } as Company;

describe('CompanyListComponent: estado', () => {
    let fixture: ComponentFixture<CompanyListComponent>;
    let component: CompanyListComponent;
    let dispatch: jest.SpyInstance;
    const router = { navigate: jest.fn() };

    beforeEach(() => {
        jest.clearAllMocks();
        TestBed.configureTestingModule({
            imports: [CompanyListComponent],
            providers: [
                provideNoopAnimations(),
                provideHttpClient(),
                provideMockStore({
                    initialState: { departmentCity: { departments: { ids: [], entities: {} }, cities: { ids: [], entities: {} } } },
                    selectors: [
                        { selector: selectAllCompanies, value: [active, inactive] },
                        { selector: selectCompaniesLoading, value: false },
                        { selector: selectSelectedCompany, value: null }
                    ]
                }),
                { provide: Router, useValue: router }
            ]
        });
        dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');
        fixture = TestBed.createComponent(CompanyListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(async () => {
        await fixture.whenStable();
        TestBed.inject(MockStore).resetSelectors();
    });

    function menuOf(company: Company): MenuItem[] {
        jest.spyOn(component.rowMenu, 'toggle').mockImplementation(() => undefined);
        component.openRowMenu(new MouseEvent('click'), company);

        return component.rowMenuItems;
    }

    function acceptConfirmationOf(item: string, company: Company): Confirmation {
        const confirmation = fixture.debugElement.injector.get(ConfirmationService);
        const confirm = jest.spyOn(confirmation, 'confirm').mockImplementation(() => confirmation);
        menuOf(company)
            .find((entry) => entry.label === item)!
            .command!({});
        const request = confirm.mock.calls[0][0];
        request.accept!();

        return request;
    }

    const labels = (items: MenuItem[]) => items.filter((item) => !item.separator).map((item) => item.label);

    it('muestra la columna Estado con Activa e Inactiva', () => {
        const text = fixture.nativeElement.textContent;

        expect(component.cols.map((col) => col.header)).toEqual(['Logo', 'Nombre', 'Correo', 'Estado']);
        expect(text).toContain('Activa');
        expect(text).toContain('Inactiva');
    });

    it.each([
        ['all', [1, 2]],
        ['active', [1]],
        ['inactive', [2]]
    ] as const)('filtra por %s', async (filter, ids) => {
        component.onStatusFilterChange(filter);

        const rows = await firstValueFrom(component.companies$);

        expect(rows.map((row) => row.id)).toEqual(ids);
    });

    it('exporta el estado en español', async () => {
        const rows = await firstValueFrom(component.companies$);

        expect(rows.map((row) => row.statusLabel)).toEqual(['Activa', 'Inactiva']);
    });

    it('ofrece Inactivar en una compañía activa y no Eliminar', () => {
        expect(labels(menuOf(active))).toEqual(['Ver detalle', 'Editar', 'Licencias', 'Facturador electrónico', 'Inactivar']);
    });

    it('en una inactiva solo ofrece ver el detalle y reactivar', () => {
        expect(labels(menuOf(inactive))).toEqual(['Ver detalle', 'Reactivar']);
    });

    it('inactiva tras confirmar', () => {
        const request = acceptConfirmationOf('Inactivar', active);

        expect(request.message).toContain('Sus usuarios no podrán ingresar. Sus datos se conservan.');
        expect(dispatch).toHaveBeenCalledWith(CompaniesActions.deactivateCompany({ id: 1 }));
    });

    it('reactiva tras confirmar', () => {
        const request = acceptConfirmationOf('Reactivar', inactive);

        expect(request.message).toContain('Sus usuarios podrán volver a ingresar.');
        expect(dispatch).toHaveBeenCalledWith(CompaniesActions.activateCompany({ id: 2 }));
    });

    it('al hacer clic en una inactiva abre el detalle y no la edición', () => {
        component.onRowClick(inactive);

        expect(dispatch).toHaveBeenCalledWith(CompaniesActions.loadCompany({ id: 2 }));
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('al hacer clic en una activa abre la edición', () => {
        component.onRowClick(active);

        expect(router.navigate).toHaveBeenCalledWith(['/companies/edit', 1]);
    });
});
