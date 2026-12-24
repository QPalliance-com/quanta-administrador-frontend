import { TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { Company } from '@/core/models';
import { selectAllCompanies, selectCompaniesLoading } from '@/features/companies/state/selectors/companies.selectors';
import { selectAllUsers, selectUsersLoading } from '@/features/users/state/selectors/users.selectors';
import { MainDashboardComponent } from './main-dashboard';

describe('MainDashboardComponent: compañías', () => {
    it('solo cuenta las compañías activas', () => {
        TestBed.configureTestingModule({
            imports: [MainDashboardComponent],
            providers: [
                provideMockStore({
                    selectors: [
                        {
                            selector: selectAllCompanies,
                            value: [{ id: 1, recordState: 'active' } as Company, { id: 2, recordState: 'inactive' } as Company]
                        },
                        { selector: selectCompaniesLoading, value: false },
                        { selector: selectAllUsers, value: [] },
                        { selector: selectUsersLoading, value: false }
                    ]
                })
            ]
        });

        const component = TestBed.createComponent(MainDashboardComponent).componentInstance;

        expect(component.companiesCount()).toBe(1);
    });
});
