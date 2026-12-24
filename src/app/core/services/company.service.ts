import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Company, CompanyRequest } from '../models/company.model';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { localErrorHandling } from '@/core/interceptors/local-error-handling';

@Injectable({ providedIn: 'root' })
export class CompanyService {
    private readonly baseUrl = `${environment.adminApiUrl}companies`;
    private readonly allStatesQuery = 'recordStates=active,inactive';

    constructor(private http: HttpClient) {}

    private extractSubdomain(): string {
        const host = window.location.hostname;
        const parts = host.split('.');
        if (parts.length < 3) return 'dev';
        return parts[0];
    }

    loadCompanies() {
        return this.http.get<ApiResponse<Company[]>>(`${this.baseUrl}?${this.allStatesQuery}`);
    }

    loadCompanyById(id: number) {
        return this.http.get<ApiResponse<Company>>(`${this.baseUrl}/${id}?${this.allStatesQuery}`);
    }

    loadCompany() {
        return this.http.get<ApiResponse<Company>>(`${this.baseUrl}/${this.extractSubdomain()}`);
    }

    // Manejo local: el 422 de identificación (60/61/62) se mapea al campo del formulario, no al toast global
    createCompany(company: CompanyRequest) {
        return this.http.post<ApiResponse<Company>>(this.baseUrl, { data: company }, { context: localErrorHandling() });
    }

    updateCompany(company: CompanyRequest) {
        return this.http.put<ApiResponse<Company>>(this.baseUrl, { data: company }, { context: localErrorHandling() });
    }

    patchCompany(id: number, changes: Partial<Company>) {
        return this.http.patch<ApiResponse<Company>>(`${this.baseUrl}/${id}`, changes);
    }

    deactivateCompany(id: number) {
        return this.changeState(id, 'deactivate');
    }

    activateCompany(id: number) {
        return this.changeState(id, 'activate');
    }

    private changeState(id: number, operation: 'deactivate' | 'activate') {
        return this.http.patch<void>(`${this.baseUrl}/${id}/${operation}`, null, { context: localErrorHandling() });
    }

    updateCompanyBySubdomain(company: Company) {
        const subdomain = this.extractSubdomain();
        return this.http.put<ApiResponse<Company>>(`${this.baseUrl}/${subdomain}`, company);
    }
}
