import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { FileUploadModule, UploadEvent } from 'primeng/fileupload';
import { CheckboxModule } from 'primeng/checkbox';
import { Company, generateTenantSlug, CompanyRequest, isInactiveCompany } from '@/core/models';
import { MessageService } from 'primeng/api';
import { City, Department } from '@/core/models/department-city.model';
import { IdentificationType } from '@/core/models/identification-type.model';
import { Timezone } from '@/core/models/timezone.model';
import { buildNumberValidator } from '@/core/validators/identification-number.validator';
import {
    addressValidator,
    colombianPostalCodeValidator,
    companyNameValidator,
    identificationNumberLengthValidator,
    identificationTypeValidator,
    maxTextValidator,
    optionalEmailValidator,
    personNameValidator,
    phoneValidator,
    requiredEmailValidator,
    requiredTextValidator,
    tenantSlugValidator,
    verificationDigitValidator,
    websiteValidator
} from '@/core/validators/company-field.validators';
import { ToastModule } from 'primeng/toast';
import { SelectModule } from 'primeng/select';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { Store } from '@ngrx/store';
import { DepartmentCityActions, initLocationData } from '@/core/state/actions/department-city.actions';
import { selectAllDepartments, selectCitiesByDepartmentCode } from '@/core/state/selectors/department-city.selectors';
import { IdentificationTypeActions } from '@/core/state/actions/identification-type.actions';
import { selectAllIdentificationTypes } from '@/core/state/selectors/identification-type.selectors';
import { TimezoneActions } from '@/core/state/actions/timezone.actions';
import { selectAllTimezones } from '@/core/state/selectors/timezone.selectors';
import { Observable, Subject, combineLatest, filter, map, of, startWith, switchMap, takeUntil, distinctUntilChanged } from 'rxjs';
import { TooltipModule } from 'primeng/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { CompaniesActions } from '../../state/actions/companies.actions';
import { CountriesActions } from '../../state/actions/countries.actions';
import { selectSelectedCompany, selectCompaniesLoading, selectCompaniesFieldError } from '../../state/selectors/companies.selectors';
import { selectAllCountries } from '../../state/selectors/countries.selectors';

const COUNTRY_DEPENDENT_FIELDS = ['phone', 'contactPhoneBilling', 'postalCode'];

// Texto de formato por código de tipo de identificación (refleja las reglas del backend, ms-admin V64)
const IDENTIFICATION_FORMAT_HINTS: Record<string, string> = {
    NIT: 'Formato: 9 o 10 dígitos, sin guiones ni dígito de verificación',
    CC: 'Formato: entre 6 y 10 dígitos',
    CE: 'Formato: entre 6 y 7 dígitos',
    RFC: 'Formato: 12 caracteres (persona moral) o 13 (persona física), se convierte a mayúsculas',
    CURP: 'Formato: 18 caracteres, se convierte a mayúsculas'
};

@Component({
    standalone: true,
    selector: 'app-company-form',
    templateUrl: './company-form.html',
    imports: [CommonModule, ToastModule, TooltipModule, InputTextModule, SelectModule, ButtonModule, FileUploadModule, CheckboxModule, ReactiveFormsModule, ProgressSpinnerModule]
})
export class CompanyFormComponent implements OnInit, OnDestroy {
    private fb = inject(FormBuilder);
    private store = inject(Store);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private messageService = inject(MessageService);
    private destroy$ = new Subject<void>();

    rutFileUrlFile: File | null = null;
    certificateFileFile: File | null = null;
    orgChartFileFile: File | null = null;
    logoFile: File | null = null;

    form!: FormGroup;
    isEditMode = false;
    companyName = signal<string>('');
    companyId!: number;

    loading$ = this.store.select(selectCompaniesLoading);
    countries = toSignal(this.store.select(selectAllCountries), { initialValue: [] });
    departments$!: Observable<Department[]>;
    cities$!: Observable<City[]>;

    identificationTypeOptions$!: Observable<{ label: string; value: string }[]>;
    // Tipo de identificación seleccionado (del catálogo del país); null si no hay o es legado/no cargado
    selectedType = signal<IdentificationType | null>(null);

    timezones$!: Observable<Timezone[]>;
    timezoneOptions$!: Observable<{ label: string; value: string }[]>;

    // Ayuda visible bajo el número de identificación: se muestra solo si hay tipo seleccionado con texto de formato
    identificationFormatHint(): string | null {
        const code = this.selectedType()?.code;
        return code ? (IDENTIFICATION_FORMAT_HINTS[code] ?? null) : null;
    }

    legalTypes = [
        { label: 'Persona Natural', value: 'natural' },
        { label: 'Persona Jurídica', value: 'juridical' }
    ];
    taxRegimes = [
        { label: 'Régimen Común', value: 'comun' },
        { label: 'Régimen Simplificado', value: 'simplificado' }
    ];
    taxResponsibilities = [
        { label: 'Responsable de IVA', value: 'iva' },
        { label: 'No responsable de IVA', value: 'no_iva' }
    ];
    sectors = [
        { label: 'Comercio', value: 'comercio' },
        { label: 'Servicios', value: 'servicios' },
        { label: 'Industria', value: 'industria' }
    ];
    currencies = [
        { label: 'Peso Colombiano (COP)', value: 'COP' },
        { label: 'Dólar (USD)', value: 'USD' },
        { label: 'Euro (EUR)', value: 'EUR' }
    ];

    onLogoFileChange(event: any): void {
        const file = event.files?.[0];
        if (file) {
            this.logoFile = file;
            this.fileToBase64(file).then((base64) => this.form.patchValue({ logoUrl: base64 }));
        }
    }

    private fileToBase64(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
        });
    }

    onRutFileChange(event: any): void {
        const file = event.files?.[0];
        if (file) {
            this.rutFileUrlFile = file;
            this.fileToBase64(file).then((base64) => this.form.patchValue({ taxRegistrationDocUrl: base64 }));
        }
    }

    onCertificateFileChange(event: any): void {
        const file = event.files?.[0];
        if (file) {
            this.certificateFileFile = file;
            this.fileToBase64(file).then((base64) => this.form.patchValue({ certificateFile: base64 }));
        }
    }

    onOrgChartFileChange(event: any): void {
        const file = event.files?.[0];
        if (file) {
            this.orgChartFileFile = file;
            this.fileToBase64(file).then((base64) => this.form.patchValue({ orgChartFile: base64 }));
        }
    }

    isInvalid(fieldName: string): boolean {
        const field = this.form.get(fieldName);
        return !!(field?.errors && (field.dirty || field.touched));
    }

    getError(fieldName: string): string {
        const control = this.form.get(fieldName);
        if (!control || !control.errors) return '';

        if (control.errors['server']) return control.errors['server'];
        if (control.errors['rule']) return control.errors['rule'];
        if (control.errors['required']) return 'Este campo es requerido';
        if (control.errors['pattern']) return 'El formato no es válido para el tipo de identificación seleccionado';

        return 'Este campo es inválido';
    }

    ngOnInit(): void {
        this.buildForm();
        // Descarta un error de campo de un intento anterior antes de suscribirse
        this.store.dispatch(CompaniesActions.clearError());

        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.isEditMode = true;
            this.companyId = +id;
            // El país es inmutable: sin preselección y deshabilitado (no viaja en form.value)
            this.form.get('countryCode')!.reset({ value: null, disabled: true });
            this.form.get('tenantSlug')!.disable();
            this.store.dispatch(CompaniesActions.loadCompany({ id: this.companyId }));

            this.store.select(selectSelectedCompany)
                .pipe(filter(Boolean), takeUntil(this.destroy$))
                .subscribe((company: Company) => {
                    if (this.isBlockedForEdit(company)) {
                        this.leaveInactiveCompany();

                        return;
                    }

                    this.companyName.set(company.companyName);
                    this.form.patchValue(company);
                    this.form.markAllAsTouched();
                    // El país es inmutable: se usa el de la company, nunca null
                    if (company.countryCode) {
                        this.store.dispatch(DepartmentCityActions.loadDepartments({ countryCode: company.countryCode }));
                        this.store.dispatch(IdentificationTypeActions.loadIdentificationTypes({ countryCode: company.countryCode }));
                        this.store.dispatch(TimezoneActions.loadTimezones({ countryCode: company.countryCode }));
                    }
                });
        }

        this.store.dispatch(initLocationData());
        this.store.dispatch(CountriesActions.loadCountries());

        // Solo los departamentos del país seleccionado (el state acumula los de todos los países)
        const countryCode$ = this.form.get('countryCode')!.valueChanges.pipe(
            startWith(this.form.get('countryCode')!.value),
            map(() => this.form.get('countryCode')!.getRawValue() as string | null),
            distinctUntilChanged()
        );
        this.departments$ = combineLatest([this.store.select(selectAllDepartments), countryCode$]).pipe(
            map(([departments, countryCode]) => departments.filter((d) => d.countryCode === countryCode))
        );

        // Tipos de identificación del país del form (el state acumula los de todos los países)
        const identificationTypes$ = combineLatest([this.store.select(selectAllIdentificationTypes), countryCode$]).pipe(
            map(([types, countryCode]) => types.filter((t) => t.countryCode === countryCode))
        );
        const identificationTypeCode$ = this.form.get('identificationType')!.valueChanges.pipe(
            startWith(this.form.get('identificationType')!.value as string | null),
            distinctUntilChanged()
        );

        // Opciones del select; en edición un tipo legado fuera del catálogo se muestra tal cual (el backend valida al guardar)
        this.identificationTypeOptions$ = combineLatest([identificationTypes$, identificationTypeCode$]).pipe(
            map(([types, code]) => {
                const options = types.map((t) => ({ label: t.displayName, value: t.code }));
                if (this.isEditMode && code && !types.some((t) => t.code === code)) {
                    options.push({ label: code, value: code });
                }
                return options;
            })
        );

        // Cambia el tipo (o llega el catálogo): recalcula dígito de verificación y validador del número
        combineLatest([identificationTypes$, identificationTypeCode$])
            .pipe(takeUntil(this.destroy$))
            .subscribe(([types, code]) => this.applyIdentificationType(types.find((t) => t.code === code) ?? null));

        // Mayúsculas automáticas: el match del backend es case-sensitive sobre el valor ya normalizado
        this.form
            .get('numberIdentification')!
            .valueChanges.pipe(takeUntil(this.destroy$))
            .subscribe((value) => {
                if (typeof value === 'string' && value !== value.toUpperCase()) {
                    this.form.get('numberIdentification')!.setValue(value.toUpperCase(), { emitEvent: false });
                }
            });

        this.revalidateOnCountryChange();

        this.store
            .select(selectCompaniesFieldError)
            .pipe(filter(Boolean), takeUntil(this.destroy$))
            .subscribe(({ field, message }) => {
                const control = this.form.get(field);
                control?.setErrors({ server: message });
                control?.markAsTouched();
            });

        if (!this.isEditMode) {
            this.store.dispatch(
                IdentificationTypeActions.loadIdentificationTypes({
                    countryCode: this.form.get('countryCode')!.value
                })
            );
            this.store.dispatch(TimezoneActions.loadTimezones({ countryCode: this.form.get('countryCode')!.value }));
            this.form
                .get('countryCode')!
                .valueChanges.pipe(takeUntil(this.destroy$), distinctUntilChanged())
                .subscribe((countryCode) => {
                    // Tipos y formatos dependen del país: se limpia la identificación completa
                    this.form.patchValue({
                        departmentCode: null,
                        cityCode: null,
                        identificationType: null,
                        numberIdentification: '',
                        verificationDigit: '',
                        timeZone: null
                    });
                    if (countryCode) {
                        this.store.dispatch(DepartmentCityActions.loadDepartments({ countryCode }));
                        this.store.dispatch(IdentificationTypeActions.loadIdentificationTypes({ countryCode }));
                        this.store.dispatch(TimezoneActions.loadTimezones({ countryCode }));
                    }
                });
        }

        // Zonas horarias del país del form (el state acumula las de todos los países)
        this.timezones$ = combineLatest([this.store.select(selectAllTimezones), countryCode$]).pipe(
            map(([timezones, countryCode]) => timezones.filter((t) => t.countryCode === countryCode))
        );
        const timeZoneValue$ = this.form.get('timeZone')!.valueChanges.pipe(
            startWith(this.form.get('timeZone')!.value as string | null),
            distinctUntilChanged()
        );

        // En edición una zona legada fuera del catálogo (p. ej. 'UTC-5' del default de V70) se muestra tal cual
        this.timezoneOptions$ = combineLatest([this.timezones$, timeZoneValue$]).pipe(
            map(([timezones, value]) => {
                const options = timezones.map((t) => ({ label: t.displayName, value: t.ianaId }));
                if (this.isEditMode && value && !timezones.some((t) => t.ianaId === value)) {
                    options.push({ label: value, value });
                }
                return options;
            })
        );

        // Se suscribe después del reset por país para que la preselección no se pise
        this.timezones$.pipe(takeUntil(this.destroy$)).subscribe((timezones) => this.applyTimezones(timezones));

        const departmentCode$ = this.form.get('departmentCode')!.valueChanges.pipe(
            startWith(this.form.get('departmentCode')!.value as string | null),
            distinctUntilChanged()
        );
        this.cities$ = combineLatest([countryCode$, departmentCode$]).pipe(
            switchMap(([countryCode, departmentCode]) =>
                departmentCode ? this.store.select(selectCitiesByDepartmentCode(countryCode, departmentCode)) : of([])
            )
        );

        this.form
            .get('departmentCode')
            ?.valueChanges.pipe(takeUntil(this.destroy$), distinctUntilChanged())
            .subscribe(() => {
                this.form.patchValue({ cityCode: null }, { emitEvent: false });
            });
    }

    /**
     * Ajusta validadores según el tipo seleccionado: el dígito solo aplica si hasVerificationDigit
     * y el número se valida contra el validationRegex del tipo. Sin tipo conocido (legado/no cargado) no se
     * valida formato en cliente ni se exige dígito.
     */
    private applyIdentificationType(type: IdentificationType | null): void {
        this.selectedType.set(type);

        const number = this.form.get('numberIdentification')!;
        number.setValidators([identificationNumberLengthValidator, buildNumberValidator(type)]);
        number.updateValueAndValidity({ emitEvent: false });

        const digit = this.form.get('verificationDigit')!;
        if (type?.hasVerificationDigit) {
            digit.setValidators([requiredTextValidator, verificationDigitValidator]);
        } else {
            digit.clearValidators();
            if (type) digit.setValue('', { emitEvent: false });
        }
        digit.updateValueAndValidity({ emitEvent: false });
    }

    /**
     * Una sola zona del país: se fija y se deshabilita. Varias: se preselecciona la default solo si el campo
     * está vacío, para no pisar la zona guardada de la company en edición.
     */
    private applyTimezones(timezones: Timezone[]): void {
        const control = this.form.get('timeZone')!;
        if (timezones.length === 1) {
            control.setValue(timezones[0].ianaId, { emitEvent: false });
            control.disable({ emitEvent: false });
            return;
        }

        control.enable({ emitEvent: false });
        if (!control.value) {
            const defaultZone = timezones.find((t) => t.isDefault);
            if (defaultZone) control.setValue(defaultZone.ianaId, { emitEvent: false });
        }
    }

    private isBlockedForEdit(company: Company): boolean {
        return company.id === this.companyId && isInactiveCompany(company);
    }

    private leaveInactiveCompany(): void {
        this.messageService.add({
            severity: 'warn',
            summary: 'Compañía inactiva',
            detail: 'Reactiva la compañía para modificar sus datos'
        });
        this.router.navigate(['/companies/list']);
    }

    private revalidateOnCountryChange(): void {
        this.form
            .get('countryCode')!
            .valueChanges.pipe(takeUntil(this.destroy$))
            .subscribe(() =>
                COUNTRY_DEPENDENT_FIELDS.forEach((field) => this.form.get(field)!.updateValueAndValidity({ emitEvent: false }))
            );
    }

    private suggestTenantSlugFromName(): void {
        this.form
            .get('companyName')!
            .valueChanges.pipe(takeUntil(this.destroy$), distinctUntilChanged())
            .subscribe((companyName) => this.suggestTenantSlug(companyName));
    }

    private suggestTenantSlug(companyName: string | null): void {
        const slug = this.form.get('tenantSlug')!;
        if (this.isEditMode || slug.dirty) return;

        slug.setValue(generateTenantSlug(companyName ?? ''), { emitEvent: false });
    }

    private buildForm(): void {
        this.form = this.fb.group({
            id: [null],
            countryCode: ['CO', Validators.required],
            logoUrl: [''],
            companyName: ['', companyNameValidator],
            identificationType: [null, identificationTypeValidator],
            numberIdentification: ['', identificationNumberLengthValidator],
            verificationDigit: [''],
            timeZone: [null],
            email: ['', requiredEmailValidator],
            names: ['', personNameValidator],
            lastNames: ['', personNameValidator],
            phone: ['', phoneValidator],
            taxRegistrationDocUrl: [''],
            certificateFile: [''],
            tenantSlug: ['', tenantSlugValidator],
            website: ['', websiteValidator],
            providerCustomerPmId: ['PENDI'],
            identifyProvider: ['', [requiredTextValidator, maxTextValidator(50)]],
            orgChartFile: [''],
            address: ['', addressValidator],
            departmentCode: [null, Validators.required],
            cityCode: [null, Validators.required],
            onBoardingComplete: [false],
            postalCode: ['', [maxTextValidator(10), colombianPostalCodeValidator]],
            fullNameBilling: ['', maxTextValidator(200)],
            emailBilling: ['', optionalEmailValidator],
            contactPhoneBilling: ['', phoneValidator]
        });

        this.suggestTenantSlugFromName();
    }

    onUpload(_event: UploadEvent): void {}

    onSubmit(): void {
        // En creación el país es obligatorio: no se envía hasta que el catálogo esté cargado
        if (!this.isEditMode && !this.countries().length) return;

        if (this.form.invalid) {
            Object.keys(this.form.controls).forEach((key) => {
                this.form.get(key)?.markAsTouched();
            });
            return;
        }

        const formData = this.form.getRawValue();
        const companyRequest = this.toCompanyRequest(formData);

        if (this.isEditMode && this.companyId) {
            companyRequest.id = this.companyId;
            this.store.dispatch(CompaniesActions.updateCompany({ company: companyRequest }));
        } else {
            companyRequest.countryCode = formData.countryCode;
            this.store.dispatch(CompaniesActions.createCompany({ company: companyRequest }));
        }
    }

    private toCompanyRequest(formData: any): CompanyRequest {
        return {
            logoUrl: formData.logoUrl,
            companyName: formData.companyName,
            identificationType: formData.identificationType,
            numberIdentification: String(formData.numberIdentification ?? '').trim().toUpperCase(),
            providerCustomerPmId: formData.providerCustomerPmId,
            identifyProvider: formData.identifyProvider,
            verificationDigit: this.selectedType()?.hasVerificationDigit ? formData.verificationDigit : undefined,
            email: formData.email,
            tenantSlug: formData.tenantSlug,
            taxRegistrationDocUrl: formData.taxRegistrationDocUrl,
            website: formData.website,
            address: formData.address,
            departmentCode: formData.departmentCode,
            cityCode: formData.cityCode,
            timeZone: formData.timeZone || undefined,
            names: formData.names,
            lastNames: formData.lastNames,
            phone: formData.phone,
            onBoardingComplete: formData.onBoardingComplete ?? false,
            postalCode: this.clearableValue(formData.postalCode),
            fullNameBilling: this.clearableValue(formData.fullNameBilling),
            emailBilling: this.clearableValue(formData.emailBilling),
            contactPhoneBilling: this.clearableValue(formData.contactPhoneBilling)
        };
    }

    private clearableValue(value: string | null): string | undefined {
        return this.isEditMode ? (value ?? '') : value || undefined;
    }

    cancel(): void {
        this.router.navigate(['/companies/list']);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
