import { Component, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { ConfirmationService, MessageService, MenuItem } from 'primeng/api';
import { Table, TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Column, ExportColumn } from '../../../../core/models/table-options.model';
import { Company, isInactiveCompany } from '@/core/models';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { COMPANY_STATUS_FILTERS, CompanyStatusFilter, toCompanyRows } from '../../utils/company-status';
import { TooltipModule } from 'primeng/tooltip';
import { InputIconModule } from 'primeng/inputicon';
import { Router } from '@angular/router';
import { Drawer } from 'primeng/drawer';
import { Menu } from 'primeng/menu';
import { ExportToolbarComponent } from '@/shared/components/export-toolbar/export-toolbar';
import { BehaviorSubject, Subject, combineLatest, map, takeUntil } from 'rxjs';
import { Store } from '@ngrx/store';
import { CompaniesActions } from '../../state/actions/companies.actions';
import { selectAllCompanies, selectCompaniesLoading, selectSelectedCompany } from '../../state/selectors/companies.selectors';
import { LocationNamePipe } from '@/core/pipes/location-name.pipe';
import { initLocationData } from '@/core/state/actions/department-city.actions';
import { AccountingProviderDialogComponent } from '@/features/accounting-provider/components/accounting-provider-dialog/accounting-provider-dialog';

@Component({
    selector: 'app-company-list',
    standalone: true,
    imports: [
        CommonModule,
        InputIconModule,
        TableModule,
        InputTextModule,
        TooltipModule,
        ButtonModule,
        RippleModule,
        ToastModule,
        ToolbarModule,
        TagModule,
        SelectModule,
        FormsModule,
        ConfirmDialogModule,
        Drawer,
        Menu,
        ExportToolbarComponent,
        LocationNamePipe,
        AccountingProviderDialogComponent
    ],
    providers: [MessageService, ConfirmationService],
    templateUrl: './company-list.html'
})
export class CompanyListComponent implements OnInit, OnDestroy {
    private store = inject(Store);
    private confirmationService = inject(ConfirmationService);
    private router = inject(Router);
    private destroy$ = new Subject<void>();

    filterFields: string[] = ['companyName', 'legalType', 'email'];
    cols!: Column[];
    exportColumns!: ExportColumn[];

    readonly statusFilters = COMPANY_STATUS_FILTERS;
    readonly isInactive = isInactiveCompany;
    readonly statusFilter$ = new BehaviorSubject<CompanyStatusFilter>('all');
    companies$ = combineLatest([this.store.select(selectAllCompanies), this.statusFilter$]).pipe(
        map(([companies, filter]) => toCompanyRows(companies, filter))
    );
    companiesLoading$ = this.store.select(selectCompaniesLoading);
    selectedCompany: Company | null = null;
    displayViewDrawer = false;
    rowMenuItems: MenuItem[] = [];
    accountingDialogVisible = false;
    accountingCompany: Company | null = null;
    private viewRequested = false;

    @ViewChild('companiesTable') companiesTable!: Table;
    @ViewChild('rowMenu') rowMenu!: Menu;

    colTooltips: Record<string, string> = {
        logoUrl: 'Logo de la compañía',
        companyName: 'Nombre legal de la compañía',
        legalType: 'Tipo de persona jurídica o natural',
        numberIdentification: 'NIT o identificación',
        email: 'Correo electrónico',
        statusLabel: 'Estado de la compañía',
        sector: 'Sector económico',
        currency: 'Moneda principal',
        address: 'Dirección principal'
    };

    ngOnInit(): void {
        this.store.dispatch(CompaniesActions.loadCompanies());
        this.store.dispatch(initLocationData());
        this.initializeColumns();

        this.store.select(selectSelectedCompany)
            .pipe(takeUntil(this.destroy$))
            .subscribe((company) => {
                // Solo abre el drawer si fue esta pantalla quien pidió el detalle;
                // selectedCompany también lo deja company-form al editar.
                if (company && this.viewRequested) {
                    this.viewRequested = false;
                    this.selectedCompany = company;
                    this.displayViewDrawer = true;
                }
            });
    }

    private initializeColumns(): void {
        this.cols = [
            { field: 'logoUrl', header: 'Logo', customExportHeader: 'Logo' },
            { field: 'companyName', header: 'Nombre', customExportHeader: 'Nombre legal' },
            { field: 'legalType', header: 'Tipo', customExportHeader: 'Tipo' },
            { field: 'email', header: 'Correo', customExportHeader: 'Correo electrónico' },
            { field: 'statusLabel', header: 'Estado', customExportHeader: 'Estado' }
        ];
        this.exportColumns = this.cols.map((col) => ({ title: col.header, dataKey: col.field }));
    }

    onGlobalFilter(table: Table, event: Event): void {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    openNew(): void {
        this.router.navigate(['/companies/new']);
    }

    navigateToView(companyId: string | number): void {
        if (companyId) {
            this.viewRequested = true;
            this.store.dispatch(CompaniesActions.loadCompany({ id: Number(companyId) }));
        }
    }

    navigateToEdit(companyId: string | number): void {
        if (companyId) {
            this.router.navigate(['/companies/edit', companyId]);
        }
    }

    openRowMenu(event: MouseEvent, company: Company): void {
        event.stopPropagation();
        this.rowMenuItems = isInactiveCompany(company) ? this.inactiveMenuItems(company) : this.activeMenuItems(company);
        this.rowMenu.toggle(event);
    }

    onRowClick(company: Company): void {
        if (isInactiveCompany(company)) {
            this.navigateToView(company.id);
        } else {
            this.editCompany(company);
        }
    }

    onStatusFilterChange(filter: CompanyStatusFilter): void {
        this.statusFilter$.next(filter);
    }

    private viewMenuItem(company: Company): MenuItem {
        return {
            label: 'Ver detalle',
            icon: 'pi pi-eye',
            command: () => this.navigateToView(company.id!)
        };
    }

    private activeMenuItems(company: Company): MenuItem[] {
        return [
            this.viewMenuItem(company),
            {
                label: 'Editar',
                icon: 'pi pi-pencil',
                command: () => this.navigateToEdit(company.id!)
            },
            {
                label: 'Licencias',
                icon: 'pi pi-credit-card',
                command: () => this.router.navigate(['/companies', company.id, 'licences'])
            },
            {
                label: 'Facturador electrónico',
                icon: 'pi pi-file-edit',
                command: () => this.openAccountingDialog(company)
            },
            { separator: true },
            {
                label: 'Inactivar',
                icon: 'pi pi-ban',
                styleClass: 'danger-menu-item',
                command: () => this.deactivateCompany(company)
            }
        ];
    }

    private inactiveMenuItems(company: Company): MenuItem[] {
        return [
            this.viewMenuItem(company),
            { separator: true },
            {
                label: 'Reactivar',
                icon: 'pi pi-check-circle',
                command: () => this.activateCompany(company)
            }
        ];
    }

    openAccountingDialog(company: Company): void {
        this.accountingCompany = company;
        this.accountingDialogVisible = true;
    }

    closeAccountingDialog(): void {
        this.accountingDialogVisible = false;
    }

    editCompany(company: Company): void {
       
            this.router.navigate(['/companies/edit', company.id]);
       
    }

    deactivateCompany(company: Company): void {
        this.confirmationService.confirm({
            message: `¿Desea inactivar la compañía <b>${company.companyName}</b>? Sus usuarios no podrán ingresar. Sus datos se conservan.`,
            header: 'Inactivar compañía',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, inactivar',
            rejectLabel: 'No, cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => this.store.dispatch(CompaniesActions.deactivateCompany({ id: company.id }))
        });
    }

    activateCompany(company: Company): void {
        this.confirmationService.confirm({
            message: `¿Desea reactivar la compañía <b>${company.companyName}</b>? Sus usuarios podrán volver a ingresar.`,
            header: 'Reactivar compañía',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Sí, reactivar',
            rejectLabel: 'No, cancelar',
            acceptButtonStyleClass: 'p-button-primary',
            accept: () => this.store.dispatch(CompaniesActions.activateCompany({ id: company.id }))
        });
    }

    exportTable(_format: 'excel' | 'csv'): void {}

    ngOnDestroy(): void {
        this.store.dispatch(CompaniesActions.clearSelectedCompany());
        this.destroy$.next();
        this.destroy$.complete();
    }
}
