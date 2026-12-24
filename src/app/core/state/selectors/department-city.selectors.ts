import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DepartmentCityState, departmentAdapter, cityAdapter } from '../reducers/department-city.reducer';

export const selectDepartmentCityState = createFeatureSelector<DepartmentCityState>('departmentCity');

export const {
    selectAll: selectAllDepartments,
    selectEntities: selectDepartmentEntities,
    selectIds: selectDepartmentIds
} = departmentAdapter.getSelectors(createSelector(selectDepartmentCityState, (state) => state.departments));

export const {
    selectAll: selectAllCities,
    selectEntities: selectCityEntities,
    selectIds: selectCityIds
} = cityAdapter.getSelectors(createSelector(selectDepartmentCityState, (state) => state.cities));

export const selectDepartmentsLoaded = createSelector(
    selectDepartmentCityState,
    (state) => state.departmentsLoaded
);

export const selectCitiesLoaded = createSelector(
    selectDepartmentCityState,
    (state) => state.citiesLoaded
);

export const selectDepartmentCityLoading = createSelector(
    selectDepartmentCityState,
    (state) => state.loading
);

export const selectDepartmentCityError = createSelector(
    selectDepartmentCityState,
    (state) => state.error
);

export const selectDepartmentByCode = (countryCode: string | null | undefined, departmentCode: string) =>
    createSelector(selectAllDepartments, (departments) =>
        departments.find((d) => d.countryCode === countryCode && d.code === departmentCode)
    );

export const selectCitiesByDepartmentCode = (countryCode: string | null | undefined, departmentCode: string) =>
    createSelector(selectDepartmentByCode(countryCode, departmentCode), selectAllCities, (department, cities) =>
        cities.filter((c) => c.departmentId === department?.id)
    );

export const selectDepartmentNameByCode = (countryCode: string | null | undefined, departmentCode: string) =>
    createSelector(selectDepartmentByCode(countryCode, departmentCode), (department) => department?.name ?? '');

export const selectCityNameByCode = (countryCode: string | null | undefined, departmentCode: string, cityCode: string) =>
    createSelector(
        selectCitiesByDepartmentCode(countryCode, departmentCode),
        (cities) => cities.find((c) => c.code === cityCode)?.name ?? ''
    );
