import { TestBed } from '@angular/core/testing';
import { SimpleChange } from '@angular/core';
import { provideMockActions } from '@ngrx/effects/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { EMPTY, firstValueFrom } from 'rxjs';
import { Company, LicenseConfigOverride } from '@/core/models';
import { selectAllCompanies } from '@/features/companies/state/selectors/companies.selectors';
import { selectLicenseConfigSaving } from '../../state/selectors/license-config.selectors';
import { LicenseOverrideDialogComponent } from './license-override-dialog';

const active = { id: 1, recordState: 'active' } as Company;
const inactive = { id: 2, recordState: 'inactive' } as Company;

describe('LicenseOverrideDialogComponent: compañías ofrecidas', () => {
    async function offeredCompanies(override: LicenseConfigOverride | null) {
        TestBed.configureTestingModule({
            imports: [LicenseOverrideDialogComponent],
            providers: [
                provideMockActions(() => EMPTY),
                provideMockStore({
                    selectors: [
                        { selector: selectAllCompanies, value: [active, inactive] },
                        { selector: selectLicenseConfigSaving, value: false }
                    ]
                })
            ]
        });
        const component = TestBed.createComponent(LicenseOverrideDialogComponent).componentInstance;
        component.override = override;
        component.visible = true;
        component.ngOnChanges({ visible: new SimpleChange(false, true, false) });

        return firstValueFrom(component.companies$);
    }

    it('al crear una excepción solo ofrece compañías activas', async () => {
        expect(await offeredCompanies(null)).toEqual([active]);
    });

    it('al editar conserva la compañía de la excepción aunque esté inactiva', async () => {
        expect(await offeredCompanies({ companyId: 2 } as LicenseConfigOverride)).toContain(inactive);
    });
});
