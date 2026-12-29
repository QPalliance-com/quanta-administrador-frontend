import { Component, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService, MenuItem } from 'primeng/api';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Licence } from '@/core/models';
import { TooltipModule } from 'primeng/tooltip';
import { ToolbarModule } from 'primeng/toolbar';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { Menu } from 'primeng/menu';
import { Actions, ofType } from '@ngrx/effects';
import { Subject, map, takeUntil } from 'rxjs';
import { Column } from '@/core/models/table-options.model';
import { Store } from '@ngrx/store';
import { formatMoney, isCourtesyProfile, profileName } from '@/features/licence-lots/utils/licence-lot.utils';
import { LicencesActions } from '../../../state/actions/licences.actions';
import { selectAllLicences, selectLicencesLoading, selectLicencesError } from '../../../state/selectors/licences.selectors';

@Component({
    standalone: true,
    selector: 'app-licences-list',
    templateUrl: './licences-list.html',
    imports: [
        CommonModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        ToastModule,
        ReactiveFormsModule,
        TooltipModule,
        ToolbarModule,
        DialogModule,
        InputNumberModule,
        Menu
    ],
    providers: [MessageService]
})
export class LicencesListComponent implements OnInit, OnDestroy {
    private store = inject(Store);
    private fb = inject(FormBuilder);
    private actions$ = inject(Actions);
    private destroy$ = new Subject<void>();

    filterFields: string[] = ['typeName', 'amountCop', 'currency'];
    cols!: Column[];

    // El nombre comercial viaja en la fila para que la búsqueda, el orden y la exportación no usen el código
    licences$ = this.store
        .select(selectAllLicences)
        .pipe(map((licences) => licences.map((licence) => ({ ...licence, typeName: profileName(licence.licences) }))));
    readonly formatMoney = formatMoney;
    readonly profileName = profileName;
    readonly isCourtesy = isCourtesyProfile;
    loading$ = this.store.select(selectLicencesLoading);
    error$ = this.store.select(selectLicencesError);
    selectedLicence: Licence | null = null;
    displayPriceDialog = false;
    priceForm!: FormGroup;
    rowMenuItems: MenuItem[] = [];

    @ViewChild('licencesTable') licencesTable!: Table;
    @ViewChild('rowMenu') rowMenu!: Menu;

    colTooltips: Record<string, string> = {
        typeName: 'Tipo de licencia',
        amountCop: 'Precio mensual por usuario en pesos colombianos',
        currency: 'Moneda de referencia'
    };

    ngOnInit(): void {
        this.store.dispatch(LicencesActions.loadLicences());
        this.initializeColumns();
        this.initializeRowMenu();
        this.buildPriceForm();

        this.actions$.pipe(
            ofType(LicencesActions.updateLicencePriceSuccess),
            takeUntil(this.destroy$)
        ).subscribe(() => {
            this.displayPriceDialog = false;
        });
    }

    private buildPriceForm(): void {
        this.priceForm = this.fb.group({
            amount: [null, [Validators.required, Validators.min(0)]]
        });
    }

    openPriceDialog(): void {
        if (!this.selectedLicence || isCourtesyProfile(this.selectedLicence.licences)) return;
        this.priceForm.setValue({ amount: this.selectedLicence.amountCop });
        this.displayPriceDialog = true;
    }

    submitPrice(): void {
        if (this.priceForm.invalid || !this.selectedLicence || isCourtesyProfile(this.selectedLicence.licences)) return;
        this.store.dispatch(LicencesActions.updateLicencePrice({
            id: this.selectedLicence.id,
            amount: this.priceForm.value.amount
        }));
    }

    private initializeColumns(): void {
        this.cols = [
            { field: 'typeName', header: 'Tipo de Licencia', customExportHeader: 'Tipo de Licencia' },
            { field: 'amountCop', header: 'Precio mensual (COP)', customExportHeader: 'Precio mensual (COP)' },
            { field: 'currency', header: 'Moneda', customExportHeader: 'Moneda' }
        ];
    }

    private initializeRowMenu(): void {
        this.rowMenuItems = [
            {
                label: 'Actualizar precio',
                icon: 'pi pi-dollar',
                command: () => this.openPriceDialog()
            }
        ];
    }

    onGlobalFilter(table: Table, event: Event): void {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    openRowMenu(event: Event, licence: Licence): void {
        this.selectedLicence = licence;
        this.rowMenu.toggle(event);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
