import { TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { firstValueFrom } from 'rxjs';
import { cityAdapter, departmentAdapter, initialState } from '@/core/state/reducers/department-city.reducer';
import { LocationNamePipe } from './location-name.pipe';

const departmentCity = {
    ...initialState,
    departments: departmentAdapter.setAll([{ id: 5, name: 'Bogotá', code: '11', countryCode: 'CO' }], initialState.departments),
    cities: cityAdapter.setAll([{ id: 167, name: 'Bogotá D.C.', code: '11001', departmentId: 5 }], initialState.cities)
};

const location = { countryCode: 'CO', departmentCode: '11', cityCode: '11001' };

describe('LocationNamePipe', () => {
    let pipe: LocationNamePipe;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideMockStore({ initialState: { departmentCity } })] });
        pipe = TestBed.runInInjectionContext(() => new LocationNamePipe());
    });

    it('muestra el nombre del departamento y de la ciudad a partir de los códigos', async () => {
        expect(await firstValueFrom(pipe.transform(location, 'department'))).toBe('Bogotá');
        expect(await firstValueFrom(pipe.transform(location, 'city'))).toBe('Bogotá D.C.');
    });

    it('muestra un guion cuando la empresa no tiene código guardado', async () => {
        const empty = { countryCode: 'CO', departmentCode: null, cityCode: null };

        expect(await firstValueFrom(pipe.transform(empty, 'department'))).toBe('—');
        expect(await firstValueFrom(pipe.transform(empty, 'city'))).toBe('—');
    });
});
