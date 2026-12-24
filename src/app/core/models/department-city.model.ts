export interface Department {
    id: number;
    name: string;
    code: string;
    countryCode?: string;
}
export interface City {
    id: number;
    name: string;
    code: string;
    departmentId: number;
}
