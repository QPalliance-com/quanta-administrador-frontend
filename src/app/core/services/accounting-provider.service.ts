import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AccountingProviderConfig, AccountingProviderOption, QuantaProviderConfigResult, SaveCredentialsRequest, SaveCredentialsResult } from '../models/accounting-provider.model';
import { localErrorHandling } from '../interceptors/local-error-handling';

@Injectable({ providedIn: 'root' })
export class AccountingProviderService {
    private readonly adminUrl = environment.adminApiUrl;

    constructor(private http: HttpClient) {}

    /** Catálogo de proveedores con su credentialSchema. */
    getProviders() {
        return this.http.get<ApiResponse<AccountingProviderOption[]>>(`${this.adminUrl}accounting-providers`);
    }

    /** data: null = la empresa no tiene proveedor configurado (no es un error). */
    getConfig(companyId: number) {
        return this.http.get<ApiResponse<AccountingProviderConfig | null>>(`${this.adminUrl}companies/${companyId}/accounting-provider`);
    }

    /** Guarda las credenciales de un ambiente y prueba la conexión; los 4xx los muestra el feature (422: códigos 70/71). */
    saveCredentials(companyId: number, request: SaveCredentialsRequest) {
        const data = { ...request, environment: this.toBackendEnvironment(request.environment) };
        return this.http.post<ApiResponse<SaveCredentialsResult>>(`${this.adminUrl}companies/${companyId}/accounting-provider/credentials`, { data }, { context: localErrorHandling() });
    }

    /** Contabilidad QUANTA: POST si la empresa no tiene config, PUT si ya existe. Los 4xx (409, 422) los muestra el feature. */
    saveQuantaStartDate(companyId: number, accountingStartDate: string, exists: boolean) {
        const url = `${this.adminUrl}companies/${companyId}/accounting-provider/quanta`;
        const body = { data: { accountingStartDate } };
        const options = { context: localErrorHandling() };
        return exists
            ? this.http.put<ApiResponse<QuantaProviderConfigResult>>(url, body, options)
            : this.http.post<ApiResponse<QuantaProviderConfigResult>>(url, body, options);
    }

    /** 'prod' solo llega al backend en build de producción (environment.production); en dev, qa y demo todo va como 'test'. */
    private toBackendEnvironment(env: SaveCredentialsRequest['environment']): SaveCredentialsRequest['environment'] {
        return env === 'prod' && environment.production ? 'prod' : 'test';
    }
}
