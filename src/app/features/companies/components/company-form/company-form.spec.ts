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

    function loadSelectedCompany(selected: Company = company) {
        selectSelectedCompany.setResult(selected);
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

    function updatePayload() {
        component.onSubmit();

        return dispatchedPayload(CompaniesActions.updateCompany.type);
    }

    function type(inputId: string, value: string) {
        const input: HTMLInputElement = fixture.nativeElement.querySelector(`#${inputId}`);
        input.value = value;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('blur'));
        fixture.detectChanges();
    }

    function errorOf(inputId: string): string {
        const input: HTMLElement = fixture.nativeElement.querySelector(`#${inputId}`);

        return input.parentElement!.querySelector('small.text-red-500')?.textContent?.trim() ?? '';
    }

    it('en edición el identificador está deshabilitado, no cambia con el nombre y viaja el guardado', () => {
        create('32');
        loadSelectedCompany();

        type('companyName', 'Otro Nombre SAS');

        expect(fixture.nativeElement.querySelector('#tenantSlug').disabled).toBe(true);
        expect(fixture.nativeElement.querySelector('#tenantSlug').value).toBe('acme');
        expect(updatePayload()).toEqual(expect.objectContaining({ companyName: 'Otro Nombre SAS', tenantSlug: 'acme' }));
    });

    it('en el alta propone el identificador desde el nombre', () => {
        create(null);

        type('companyName', 'Industrias Metálicas del Este Ltda');

        expect(fixture.nativeElement.querySelector('#tenantSlug').value).toBe('industrias-metalicas-del-este');
    });

    it('en el alta no pisa un identificador escrito a mano', () => {
        create(null);
        type('tenantSlug', 'mi_empresa');

        type('companyName', 'Otro Nombre SAS');

        expect(component.form.getRawValue().tenantSlug).toBe('mi_empresa');
    });

    it('un identificador con formato inválido muestra el error y no envía', () => {
        create(null);
        fillRequiredFields();
        type('tenantSlug', 'Mi Empresa');

        component.onSubmit();

        expect(errorOf('tenantSlug')).toBe(
            'El identificador de la empresa admite minúsculas, números, guion y guion bajo, hasta 30 caracteres.'
        );
        expect(dispatch.mock.calls.map(([a]) => a.type)).not.toContain(CompaniesActions.createCompany.type);
    });

    it.each([
        ['names', '123', 'Usa solo letras.'],
        ['lastNames', '123', 'Usa solo letras.'],
        ['phone', 'abc', 'Ingresa un teléfono válido.'],
        ['contactPhoneBilling', 'abc', 'Ingresa un teléfono válido.'],
        ['website', 'no es url', 'Ingresa una URL válida (https://...).'],
        ['postalCode', 'ABC', 'El código postal tiene 6 dígitos.'],
        ['fullNameBilling', 'a'.repeat(201), 'Máximo 200 caracteres'],
        ['emailBilling', 'a@b', 'Ingresa un correo válido.'],
        ['email', 'a@b', 'Ingresa un correo válido.'],
        ['companyName', '!!!', 'Ingresa el nombre de la compañía.'],
        ['address', 'abcd', 'Ingresa la dirección.'],
        ['identifyProvider', 'a'.repeat(51), 'Máximo 50 caracteres'],
        ['numberIdentification', '1'.repeat(21), 'Ingresa el número de identificación.']
    ])('%s inválido muestra su error y no envía', (field, value, message) => {
        create('32');
        loadSelectedCompany();

        type(field, value);
        component.onSubmit();

        expect(errorOf(field)).toBe(message);
        expect(dispatch.mock.calls.map(([a]) => a.type)).not.toContain(CompaniesActions.updateCompany.type);
    });

    it('con tipo que usa dígito de verificación lo exige y valida que sea un número', () => {
        create('32');
        TestBed.inject(MockStore).overrideSelector(selectAllIdentificationTypes, [
            { id: 1, countryCode: 'CO', code: 'NIT', displayName: 'NIT', validationRegex: '\\d{9,10}', hasVerificationDigit: true }
        ]);
        loadSelectedCompany();

        expect(errorOf('verificationDigit')).toBe('Este campo es requerido');

        type('verificationDigit', 'a');

        expect(errorOf('verificationDigit')).toBe('El dígito de verificación es un solo número.');
    });

    const { countryCode, ...companyWithoutCountry } = company;
    const companyWithLegacyContact = {
        ...companyWithoutCountry,
        phone: '+57 3001234567',
        postalCode: 'ABC',
        contactPhoneBilling: 'ext 12',
        countryCode
    } as Company;

    it.each(['phone', 'postalCode', 'contactPhoneBilling'])(
        'en edición un %s guardado inválido y sin cambios no bloquea el resto',
        (field) => {
            create('32');
            loadSelectedCompany(companyWithLegacyContact);

            type('website', 'https://acme.test');

            expect(errorOf(field)).toBe('');
            expect(component.form.valid).toBe(true);
            expect(updatePayload()).toEqual(
                expect.objectContaining({ phone: '+57 3001234567', postalCode: 'ABC', contactPhoneBilling: 'ext 12' })
            );
        }
    );

    it.each([
        ['phone', '+57 3009999999', 'Ingresa un teléfono válido.'],
        ['postalCode', 'ABCD', 'El código postal tiene 6 dígitos.'],
        ['contactPhoneBilling', 'ext 13', 'Ingresa un teléfono válido.']
    ])('en edición un %s que cambia sí se valida', (field, value, message) => {
        create('32');
        loadSelectedCompany(companyWithLegacyContact);

        type(field, value);

        expect(errorOf(field)).toBe(message);
        expect(component.form.valid).toBe(false);
    });

    it('en edición muestra el error de un dato guardado que el servidor siempre valida', () => {
        create('32');

        loadSelectedCompany({ ...company, names: '123' } as Company);

        expect(errorOf('names')).toBe('Usa solo letras.');
    });

    it('en el alta vuelve a validar teléfonos y código postal al cambiar de país', () => {
        create(null);
        type('phone', '+52 55 1234 5678');
        type('contactPhoneBilling', '+52 55 1234 5678');
        type('postalCode', 'C.P. 6600');
        expect(errorOf('phone')).toBe('Ingresa un teléfono válido.');

        component.form.get('countryCode')!.setValue('MX');
        fixture.detectChanges();

        expect(['phone', 'contactPhoneBilling', 'postalCode'].map(errorOf)).toEqual(['', '', '']);
    });

    const clearable = ['postalCode', 'fullNameBilling', 'emailBilling', 'contactPhoneBilling'] as const;

    it('en edición envía "" en los opcionales vaciados', () => {
        create('32');
        loadSelectedCompany({
            ...company,
            postalCode: '110111',
            fullNameBilling: 'Acme SAS',
            emailBilling: 'pagos@acme.test',
            contactPhoneBilling: '3001234567'
        } as Company);

        clearable.forEach((field) => type(field, ''));

        expect(updatePayload()).toEqual(
            expect.objectContaining({ postalCode: '', fullNameBilling: '', emailBilling: '', contactPhoneBilling: '' })
        );
    });

    it('en el alta los opcionales vacíos no viajan', () => {
        create(null);
        fillRequiredFields();

        component.onSubmit();

        const payload = dispatchedPayload(CompaniesActions.createCompany.type);
        clearable.forEach((field) => expect(payload[field]).toBeUndefined());
    });

    it('muestra en el identificador el error del servidor, también en edición', () => {
        create('32');
        loadSelectedCompany();

        selectCompaniesFieldError.setResult({ field: 'tenantSlug', message: 'Identificador fijo' });
        TestBed.inject(MockStore).refreshState();
        fixture.detectChanges();

        expect(errorOf('tenantSlug')).toBe('Identificador fijo');
    });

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
