import { City, Department } from '@/core/models/department-city.model';
import { cityAdapter, departmentAdapter, DepartmentCityState, initialState } from '../reducers/department-city.reducer';
import { selectCitiesByDepartmentCode, selectCityNameByCode, selectDepartmentNameByCode } from './department-city.selectors';

const departments: Department[] = [
    { id: 70, name: 'Guanajuato', code: '11', countryCode: 'MX' },
    { id: 5, name: 'Bogotá', code: '11', countryCode: 'CO' }
];

const cities: City[] = [
    { id: 900, name: 'Abasolo', code: '11001', departmentId: 70 },
    { id: 167, name: 'Bogotá D.C.', code: '11001', departmentId: 5 }
];

const departmentCity: DepartmentCityState = {
    ...initialState,
    departments: departmentAdapter.setAll(departments, initialState.departments),
    cities: cityAdapter.setAll(cities, initialState.cities)
};

const state = { departmentCity };

describe('selectores de ubicación por código', () => {
    it('devuelve las ciudades del departamento del país indicado', () => {
        expect(selectCitiesByDepartmentCode('CO', '11')(state).map((c) => c.id)).toEqual([167]);
        expect(selectCitiesByDepartmentCode('MX', '11')(state).map((c) => c.id)).toEqual([900]);
    });

    it('no devuelve ciudades si el departamento no existe en el país', () => {
        expect(selectCitiesByDepartmentCode('CO', '99')(state)).toEqual([]);
    });

    it('resuelve el nombre del departamento por país y código', () => {
        expect(selectDepartmentNameByCode('CO', '11')(state)).toBe('Bogotá');
    });

    it('resuelve el nombre de la ciudad por país, departamento y código', () => {
        expect(selectCityNameByCode('CO', '11', '11001')(state)).toBe('Bogotá D.C.');
    });
});
