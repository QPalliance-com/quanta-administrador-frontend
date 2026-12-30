import { generateTenantSlug } from './company.model';

describe('generateTenantSlug', () => {
    it.each([
        ['Industrias Metálicas del Este Ltda', 'industrias-metalicas-del-este'],
        ['Metalmecánica Industrial del Caribe S.A.S.', 'metalmecanica-industrial-del-c'],
        ['  Año -- Nuevo  ', 'ano-nuevo'],
        ['- Acme & Cía -', 'acme-cia'],
        ['!!!', '']
    ])('%s -> "%s"', (name, slug) => {
        expect(generateTenantSlug(name)).toBe(slug);
    });
});
