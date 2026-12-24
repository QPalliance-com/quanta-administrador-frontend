import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCAL_ERROR_HANDLING } from '@/core/interceptors/local-error-handling';
import { environment } from '../../../environments/environment';
import { CompanyService } from './company.service';

describe('CompanyService: estado de la compañía', () => {
    const baseUrl = `${environment.adminApiUrl}companies`;
    let service: CompanyService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
        service = TestBed.inject(CompanyService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('pide activas e inactivas en el listado', () => {
        service.loadCompanies().subscribe();

        http.expectOne(`${baseUrl}?recordStates=active,inactive`).flush({ data: [] });
    });

    it('pide activas e inactivas en el detalle', () => {
        service.loadCompanyById(7).subscribe();

        http.expectOne(`${baseUrl}/7?recordStates=active,inactive`).flush({ data: {} });
    });

    it.each([
        ['deactivateCompany', 'deactivate'],
        ['activateCompany', 'activate']
    ] as const)('%s llama a PATCH /{id}/%s con manejo local del error', (method, path) => {
        service[method](7).subscribe();

        const request = http.expectOne(`${baseUrl}/7/${path}`);
        expect(request.request.method).toBe('PATCH');
        expect(request.request.context.get(LOCAL_ERROR_HANDLING)).toBe(true);
        request.flush(null);
    });
});
