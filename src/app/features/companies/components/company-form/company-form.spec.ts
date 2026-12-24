import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { By } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { Select } from 'primeng/select';
import { Company } from '@/core/models';
import { cityAdapter, departmentAdapter, initialState } from '@/core/state/reducers/department-city.reducer';
import { selectAllIdentificationTypes } from '@/core/state/selectors/identification-type.selectors';
import { selectAllTimezones } from '@/core/state/selectors/timezone.selectors';
import { selectCompaniesFieldError, selectCompaniesLoading, selectSelectedCompany } from '../../state/selectors/companies.selectors';
import { selectAllCountries } from '../../state/selectors/countries.selectors';
import { CompaniesActions } from '../../state/actions/companies.actions';
import { CompanyFormComponent } from './company-form';

const departmentCity = {
    ...initialState,
    departments: departmentAdapter.setAll(
        [
            { id: 70, name: 'Guanajuato', code: '11', countryCode: 'MX' },
            { id: 5, name: 'Bogotá', code: '11', countryCode: 'CO' }
        ],
        initialState.departments
    ),
    cities: cityAdapter.setAll(
        [
            { id: 900, name: 'Abasolo', code: '11001', departmentId: 70 },
            { id: 167, name: 'Bogotá D.C.', code: '11001', departmentId: 5 }
        ],
        initialState.cities
    )
};

const company = {
    id: 32,
    companyName: 'Acme',
    identificationType: 'NIT',
    numberIdentification: '900123456',
    email: 'admin@acme.test',
    tenantSlug: 'acme',
    identifyProvider: 'keycloak',
    address: 'Calle 1',
    departmentCode: '11',
    cityCode: '11001',
    countryCode: 'CO'
} as Company;

describe('CompanyFormComponent: ubicación por código', () => {
    let fixture: ComponentFixture<CompanyFormComponent>;
    let component: CompanyFormComponent;
    let dispatch: jest.SpyInstance;

    function create(routeId: string | null) {
        TestBed.configureTestingModule({
            imports: [CompanyFormComponent],
            providers: [
                provideNoopAnimations(),
                provideHttpClient(),
                MessageService,
                provideMockStore({
                    initialState: { departmentCity },
                    selectors: [
                        { selector: selectCompaniesLoading, value: false },
                        { selector: selectCompaniesFieldError, value: null },
                        { selector: selectSelectedCompany, value: null },
                        { selector: selectAllCountries, value: [{ code: 'CO', name: 'Colombia' }] },
                        { selector: selectAllIdentificationTypes, value: [] },
                        { selector: selectAllTimezones, value: [] }
                    ]
                }),
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => routeId } } } },
                { provide: Router, useValue: { navigate: jest.fn() } }
            ]
        });
        dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');
        fixture = TestBed.createComponent(CompanyFormComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    afterEach(() => TestBed.inject(MockStore).resetSelectors());

    function fillRequiredFields() {
        const { id, countryCode, ...fields } = company;

        component.form.patchValue(fields);
    }

    function loadSelectedCompany() {
        selectSelectedCompany.setResult(company);
        TestBed.inject(MockStore).refreshState();
        fixture.detectChanges();
    }

    function select(inputId: string): Select {
        return fixture.debugElement
            .queryAll(By.directive(Select))
            .map((element) => element.componentInstance as Select)
            .find((instance) => instance.inputId === inputId)!;
    }

    function dispatchedPayload(type: string) {
        const action = dispatch.mock.calls.map(([a]) => a).find((a) => a.type === type);

        return action.company;
    }

    it('al crear envía departmentCode y cityCode', () => {
        create(null);
        fillRequiredFields();

        component.onSubmit();

        const payload = dispatchedPayload(CompaniesActions.createCompany.type);
        expect(payload).toEqual(expect.objectContaining({ departmentCode: '11', cityCode: '11001' }));
        expect(payload).not.toHaveProperty('departmentId');
        expect(payload).not.toHaveProperty('cityId');
    });

    it('en edición precarga los códigos guardados y los envía al actualizar', () => {
        create('32');
        loadSelectedCompany();

        component.onSubmit();

        expect(dispatchedPayload(CompaniesActions.updateCompany.type)).toEqual(
            expect.objectContaining({ departmentCode: '11', cityCode: '11001' })
        );
        expect(select('departmentCode').modelValue()).toBe('11');
        expect(select('cityCode').modelValue()).toBe('11001');
        expect(select('cityCode').options?.map((c) => c.id)).toEqual([167]);
    });

    it('al cambiar de departamento limpia la ciudad', () => {
        create(null);
        fillRequiredFields();

        component.form.patchValue({ departmentCode: '05' });

        expect(component.form.get('cityCode')!.value).toBeNull();
    });

    it('en edición de una compañía inactiva avisa y vuelve al listado', () => {
        create('32');
        const add = jest.spyOn(TestBed.inject(MessageService), 'add');
        selectSelectedCompany.setResult({ ...company, recordState: 'inactive' });
        TestBed.inject(MockStore).refreshState();

        expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'warn' }));
        expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/companies/list']);
    });
});
