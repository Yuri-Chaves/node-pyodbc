import { IActionQuery, ISelectQuery } from "../interfaces";
export declare const action: (query: string) => IActionQuery;
export declare const select: <T>(query: string) => ISelectQuery<T>;
