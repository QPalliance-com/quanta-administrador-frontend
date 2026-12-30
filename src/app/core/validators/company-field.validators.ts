import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

type TextCheck = (text: string, countryCode: string | null) => boolean;

const COLOMBIA = 'CO';
const LETTER = /\p{L}/u;
const MAX_EMAIL_LENGTH = 254;
const MAX_LOCAL_PART_LENGTH = 64;
const MAX_DOMAIN_LABEL_LENGTH = 63;
const LOCAL_PART = /^[^\s@.,;:()<>[\]\\"]+(\.[^\s@.,;:()<>[\]\\"]+)*$/;
const DOMAIN_LABEL = /^[^\s@.,;:()<>[\]\\"-]+(-+[^\s@.,;:()<>[\]\\"-]+)*$/;
const TENANT_SLUG = /^[a-z0-9][a-z0-9_-]{0,29}$/;
const WEBSITE = /^https?:\/\/\S+$/i;
const PERSON_NAME = /^[\p{L}\p{M} '’-]*$/u;
const SINGLE_DIGIT = /^\d$/;
const PHONE_SEPARATORS = /[\s().-]/g;
const COLOMBIAN_PHONE = /^(3\d{9}|\d{7,8}|60\d{8})$/;
const COLOMBIAN_POSTAL_CODE = /^\d{6}$/;
const INVALID_EMAIL = 'Ingresa un correo válido.';

function textOf(control: AbstractControl): string {
    return String(control.value ?? '').trim();
}

function countryOf(control: AbstractControl): string | null {
    return control.parent?.get('countryCode')?.value ?? null;
}

function errorUnless(isValid: boolean, message: string): ValidationErrors | null {
    return isValid ? null : { rule: message };
}

function requiredRule(message: string, isValid: TextCheck = () => true): ValidatorFn {
    return (control) => {
        const text = textOf(control);

        return errorUnless(!!text && isValid(text, countryOf(control)), message);
    };
}

function optionalRule(message: string, isValid: TextCheck): ValidatorFn {
    return (control) => {
        const text = textOf(control);

        return errorUnless(!text || isValid(text, countryOf(control)), message);
    };
}

const fits = (text: string, max: number): boolean => text.length <= max;

const isLocalPart = (text: string): boolean => fits(text, MAX_LOCAL_PART_LENGTH) && LOCAL_PART.test(text);

const isDomainLabel = (label: string): boolean => fits(label, MAX_DOMAIN_LABEL_LENGTH) && DOMAIN_LABEL.test(label);

function isDomain(text: string): boolean {
    const labels = text.split('.');

    return labels.length > 1 && labels.every(isDomainLabel);
}

function isEmail(text: string): boolean {
    const [localPart, domain, ...extraParts] = text.split('@');

    return fits(text, MAX_EMAIL_LENGTH) && !extraParts.length && isLocalPart(localPart) && isDomain(domain ?? '');
}

const isPhone = (text: string, countryCode: string | null): boolean =>
    countryCode === COLOMBIA ? COLOMBIAN_PHONE.test(text.replace(PHONE_SEPARATORS, '')) : fits(text, 20);

export function onlyIfChanged(storedValue: () => unknown, validator: ValidatorFn): ValidatorFn {
    return (control) => (textOf(control) === String(storedValue() ?? '').trim() ? null : validator(control));
}

export const requiredTextValidator = requiredRule('Este campo es requerido');

export const maxTextValidator = (max: number): ValidatorFn => optionalRule(`Máximo ${max} caracteres`, (text) => fits(text, max));

export const companyNameValidator = requiredRule(
    'Ingresa el nombre de la compañía.',
    (text) => text.length >= 3 && fits(text, 150) && LETTER.test(text)
);

export const requiredEmailValidator = requiredRule(INVALID_EMAIL, isEmail);

export const optionalEmailValidator = optionalRule(INVALID_EMAIL, isEmail);

export const tenantSlugValidator = requiredRule(
    'El identificador de la empresa admite minúsculas, números, guion y guion bajo, hasta 30 caracteres.',
    (text) => TENANT_SLUG.test(text)
);

export const websiteValidator = optionalRule('Ingresa una URL válida (https://...).', (text) => fits(text, 200) && WEBSITE.test(text));

export const personNameValidator = optionalRule('Usa solo letras.', (text) => fits(text, 80) && PERSON_NAME.test(text));

export const addressValidator = requiredRule('Ingresa la dirección.', (text) => text.length >= 5 && fits(text, 200));

export const identificationTypeValidator = requiredRule('Selecciona el tipo de identificación.');

export const identificationNumberLengthValidator = requiredRule('Ingresa el número de identificación.', (text) => fits(text, 20));

export const verificationDigitValidator = optionalRule('El dígito de verificación es un solo número.', (text) => SINGLE_DIGIT.test(text));

export const phoneValidator = optionalRule('Ingresa un teléfono válido.', isPhone);

export const colombianPostalCodeValidator = optionalRule(
    'El código postal tiene 6 dígitos.',
    (text, countryCode) => countryCode !== COLOMBIA || COLOMBIAN_POSTAL_CODE.test(text)
);
