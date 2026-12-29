import { FormControl, FormGroup, ValidatorFn } from '@angular/forms';
import {
    addressValidator,
    colombianPostalCodeValidator,
    companyNameValidator,
    identificationNumberLengthValidator,
    identificationTypeValidator,
    maxTextValidator,
    onlyIfChanged,
    optionalEmailValidator,
    personNameValidator,
    phoneValidator,
    requiredEmailValidator,
    requiredTextValidator,
    tenantSlugValidator,
    verificationDigitValidator,
    websiteValidator
} from './company-field.validators';

function messageOf(validator: ValidatorFn, value: unknown, countryCode = 'CO'): string | null {
    const control = new FormControl(value);
    new FormGroup({ countryCode: new FormControl(countryCode), field: control });

    return validator(control)?.['rule'] ?? null;
}

const longestLocalPart = 'a'.repeat(64);
const emailOfLength = (lastLabelLength: number) =>
    `${longestLocalPart}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(lastLabelLength)}.co`;
const email254 = emailOfLength(58);
const email255 = emailOfLength(59);
const rejectedByServer = [
    'a,b@x.co',
    'ana.@x.co',
    '.ana@x.co',
    'a..b@x.co',
    'ana(1)@x.co',
    'a;b@x.co',
    '"ana"@x.co',
    'a@x-.co',
    'a@-x.co',
    'a@x..co',
    'a@b@x.co',
    `${'a'.repeat(65)}@x.co`,
    `a@${'b'.repeat(64)}.co`
];

describe('Validadores de compañía', () => {
    it.each<[string, ValidatorFn, string, unknown[], unknown[]]>([
        ['nombre', companyNameValidator, 'Ingresa el nombre de la compañía.', ['', '   ', 'ab', ' ab ', '!!!', '123', 'a'.repeat(151)], ['abc', 'a'.repeat(150), ' Ñandú ']],
        ['correo obligatorio', requiredEmailValidator, 'Ingresa un correo válido.', ['', 'no-es-correo', 'a@b', 'a@b.', 'a b@c.co', email255], ['a@b.co', email254, ' a@b.co ']],
        ['correo opcional', optionalEmailValidator, 'Ingresa un correo válido.', ['a@b'], ['', null, 'a@b.co']],
        ['identificador', tenantSlugValidator, 'El identificador de la empresa admite minúsculas, números, guion y guion bajo, hasta 30 caracteres.', ['', 'Mi Empresa', 'x/../y', '-acme', '_acme', 'a'.repeat(31)], ['a', 'acme_1-b', 'a'.repeat(30)]],
        ['sitio web', websiteValidator, 'Ingresa una URL válida (https://...).', ['no es url', 'ftp://a.co', 'https://', `https://${'a'.repeat(193)}`], ['', null, 'HTTP://a.co', `https://${'a'.repeat(192)}`]],
        ['nombres de persona', personNameValidator, 'Usa solo letras.', ['123', 'Ana1', 'a'.repeat(81)], ['', null, "María-José D'Ávila", 'a'.repeat(80)]],
        ['dirección', addressValidator, 'Ingresa la dirección.', ['', null, 'abcd', 'a'.repeat(201)], ['abcde', 'a'.repeat(200)]],
        ['tipo de identificación', identificationTypeValidator, 'Selecciona el tipo de identificación.', ['', null], ['NIT']],
        ['número de identificación', identificationNumberLengthValidator, 'Ingresa el número de identificación.', ['', '  ', '1'.repeat(21)], ['1'.repeat(20)]],
        ['dígito de verificación', verificationDigitValidator, 'El dígito de verificación es un solo número.', ['abc', '12', 'a'], ['', '0', '9']],
        ['texto obligatorio', requiredTextValidator, 'Este campo es requerido', ['', '   ', null], ['x']],
        ['largo máximo', maxTextValidator(50), 'Máximo 50 caracteres', ['a'.repeat(51)], ['', null, 'a'.repeat(50)]]
    ])('%s', (_field, validator, message, invalid, valid) => {
        invalid.forEach((value) => expect([value, messageOf(validator, value)]).toEqual([value, message]));
        valid.forEach((value) => expect([value, messageOf(validator, value)]).toEqual([value, null]));
    });

    it('rechaza los correos que el servidor rechazaría', () => {
        rejectedByServer.forEach((value) =>
            expect([value, messageOf(optionalEmailValidator, value)]).toEqual([value, 'Ingresa un correo válido.'])
        );
    });

    it('acepta los caracteres que el servidor admite en un correo', () => {
        ["o'brien+tag@x-y.com.co", 'ana.maria_1@sub.x.co', 'josé@señal.co'].forEach((value) =>
            expect([value, messageOf(optionalEmailValidator, value)]).toEqual([value, null])
        );
    });

    it('un validador condicionado solo evalúa el valor que cambió respecto del guardado', () => {
        const validator = onlyIfChanged(() => ' +57 300 ', phoneValidator);

        expect(messageOf(validator, '+57 300')).toBeNull();
        expect(messageOf(validator, '+57 301')).toBe('Ingresa un teléfono válido.');
    });

    it('en Colombia exige celular, fijo o 60 + 8 dígitos y admite separadores', () => {
        ['abc', '123456', '123456789', '2001234567', '30012345678'].forEach((value) =>
            expect([value, messageOf(phoneValidator, value)]).toEqual([value, 'Ingresa un teléfono válido.'])
        );
        ['', null, '3001234567', '(300) 123-45.67', '1234567', '12345678', '6012345678'].forEach((value) =>
            expect([value, messageOf(phoneValidator, value)]).toEqual([value, null])
        );
    });

    it('fuera de Colombia el teléfono solo tiene tope de 20 caracteres', () => {
        expect(messageOf(phoneValidator, '+52 55 1234 5678', 'MX')).toBeNull();
        expect(messageOf(phoneValidator, '1'.repeat(21), 'MX')).toBe('Ingresa un teléfono válido.');
    });

    it('el código postal de 6 dígitos solo se exige en Colombia', () => {
        expect(messageOf(colombianPostalCodeValidator, 'ABC')).toBe('El código postal tiene 6 dígitos.');
        expect(messageOf(colombianPostalCodeValidator, '1100111')).toBe('El código postal tiene 6 dígitos.');
        expect(messageOf(colombianPostalCodeValidator, '110111')).toBeNull();
        expect(messageOf(colombianPostalCodeValidator, '')).toBeNull();
        expect(messageOf(colombianPostalCodeValidator, '06600', 'MX')).toBeNull();
    });
});
