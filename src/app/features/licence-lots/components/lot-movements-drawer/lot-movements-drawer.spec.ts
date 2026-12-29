import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LicenceLotService } from '@/core/services/licence-lot.service';
import { LotMovementsDrawerComponent } from './lot-movements-drawer';

const movement = { eventType: 'creation', quantityAdded: 1, paymentType: null, paymentReference: null, activatedBy: null, eventDate: '2026-10-07T10:21:00' };

describe('LotMovementsDrawerComponent', () => {
    it('muestra cada movimiento en su moneda; los antiguos sin moneda son USD', () => {
        TestBed.configureTestingModule({
            imports: [LotMovementsDrawerComponent],
            providers: [
                {
                    provide: LicenceLotService,
                    useValue: {
                        getMovements: () =>
                            of({ data: [{ ...movement, id: 1, amountCharged: 75 }, { ...movement, id: 2, amountCharged: 300000, currency: 'COP' }] })
                    }
                }
            ]
        });
        const fixture = TestBed.createComponent(LotMovementsDrawerComponent);
        const component = fixture.componentInstance;
        component.lot = { id: 1, roleTypeProfile: 'standard' } as never;
        component.load();

        const amounts = component.movements().map((item) => component.movementAmount(item).replace(/\s/g, ' '));
        expect(amounts).toEqual(['US$ 75', '$ 300.000']);
    });
});
