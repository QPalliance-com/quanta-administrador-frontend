import { createReducer, on } from '@ngrx/store';
import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { Company, CompanyRecordState } from '@/core/models/company.model';
import { CompaniesActions, CompanyFieldErrorField } from '../actions/companies.actions';

export interface CompaniesState {
    companies: EntityState<Company>;
    selectedCompany: Company | null;
    loading: boolean;
    error: string | null;
    fieldError: { field: CompanyFieldErrorField; message: string } | null;
}

export const companiesAdapter: EntityAdapter<Company> = createEntityAdapter<Company>();

export const initialState: CompaniesState = {
    companies: companiesAdapter.getInitialState(),
    selectedCompany: null,
    loading: false,
    error: null,
    fieldError: null
};

function withRecordState(state: CompaniesState, id: number, recordState: CompanyRecordState): CompaniesState {
    const selected = state.selectedCompany;

    return {
        ...state,
        companies: companiesAdapter.updateOne({ id, changes: { recordState } }, state.companies),
        selectedCompany: selected?.id === id ? { ...selected, recordState } : selected,
        loading: false
    };
}

export const companiesReducer = createReducer(
    initialState,

    on(CompaniesActions.loadCompanies, (state) => ({ ...state, loading: true, error: null })),
    on(CompaniesActions.loadCompaniesSuccess, (state, { companies }) => ({
        ...state,
        companies: companiesAdapter.setAll(companies, state.companies),
        loading: false
    })),
    on(CompaniesActions.loadCompaniesFailure, (state, { error }) => ({ ...state, error, loading: false })),

    on(CompaniesActions.loadCompany, (state) => ({ ...state, loading: true, error: null })),
    on(CompaniesActions.loadCompanySuccess, (state, { company }) => ({
        ...state,
        selectedCompany: company,
        loading: false
    })),
    on(CompaniesActions.loadCompanyFailure, (state, { error }) => ({ ...state, error, loading: false })),

    on(CompaniesActions.createCompany, (state) => ({ ...state, loading: true, error: null, fieldError: null })),
    on(CompaniesActions.createCompanySuccess, (state, { company }) => ({
        ...state,
        companies: companiesAdapter.addOne(company, state.companies),
        loading: false
    })),
    on(CompaniesActions.createCompanyFailure, (state, { error }) => ({ ...state, error, loading: false })),

    on(CompaniesActions.updateCompany, (state) => ({ ...state, loading: true, error: null, fieldError: null })),
    on(CompaniesActions.updateCompanySuccess, (state, { company }) => ({
        ...state,
        companies: companiesAdapter.updateOne({ id: company.id, changes: company }, state.companies),
        selectedCompany: state.selectedCompany?.id === company.id ? company : state.selectedCompany,
        loading: false
    })),
    on(CompaniesActions.updateCompanyFailure, (state, { error }) => ({ ...state, error, loading: false })),

    on(CompaniesActions.deactivateCompany, CompaniesActions.activateCompany, (state) => ({ ...state, loading: true, error: null })),
    on(CompaniesActions.deactivateCompanySuccess, (state, { id }) => withRecordState(state, id, 'inactive')),
    on(CompaniesActions.activateCompanySuccess, (state, { id }) => withRecordState(state, id, 'active')),
    on(CompaniesActions.deactivateCompanyFailure, CompaniesActions.activateCompanyFailure, (state, { error }) => ({ ...state, error, loading: false })),

    on(CompaniesActions.clearSelectedCompany, (state) => ({ ...state, selectedCompany: null })),
    on(CompaniesActions.setFieldError, (state, { field, message }) => ({ ...state, fieldError: { field, message } })),
    on(CompaniesActions.clearError, (state) => ({ ...state, error: null, fieldError: null }))
);
