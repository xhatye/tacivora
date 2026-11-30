export const MATRIX_TYPES:string[];
export function compactMatrixValue(answer:string,type?:string):{answer:string;items:string[];conflict:boolean};
export function matrixPrompt(column:{question:string;type?:string}):string;
