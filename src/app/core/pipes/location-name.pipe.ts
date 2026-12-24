import { inject, Pipe, PipeTransform } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable, of } from 'rxjs';
import { selectDepartmentNameByCode, selectCityNameByCode } from '@/core/state/selectors/department-city.selectors';
import { Company } from '@/core/models/company.model';

@Pipe({ name: 'locationName', standalone: true })
export class LocationNamePipe implements PipeTransform {
    private store = inject(Store);

    transform(company: Pick<Company, 'countryCode' | 'departmentCode' | 'cityCode'>, type: 'department' | 'city'): Observable<string> {
        return type === 'department' ? this.departmentName(company) : this.cityName(company);
    }

    private departmentName({ countryCode, departmentCode }: Pick<Company, 'countryCode' | 'departmentCode'>): Observable<string> {
        if (!departmentCode) return of('—');

        return this.store.select(selectDepartmentNameByCode(countryCode, departmentCode));
    }

    private cityName({ countryCode, departmentCode, cityCode }: Pick<Company, 'countryCode' | 'departmentCode' | 'cityCode'>): Observable<string> {
        if (!departmentCode || !cityCode) return of('—');

        return this.store.select(selectCityNameByCode(countryCode, departmentCode, cityCode));
    }
}
