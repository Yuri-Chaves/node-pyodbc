import type { IActionResult, IAggregateFunctions, IDMResult, IDelete, IInsert, IInsertMultiple, IODBCDNSConfig, IODBCNoDNSConfig, IPaginated, IPaginatedResponse, IQuery, ISelect, ISelectQuery, ISelectedResult, ITransactionQuery, IUpdate } from "./interfaces";
type TransactionResult<T> = T extends ISelectQuery<infer R> ? ISelectedResult<R> : IActionResult;
export declare class ODBCClient {
    private config;
    private pythonPath;
    constructor(config: IODBCDNSConfig, pythonPath?: string);
    constructor(config: IODBCNoDNSConfig, pythonPath?: string);
    query<T>({ query, database }: IQuery): Promise<T>;
    /**
     * Executes multiple SQL queries within a single transaction.
     *
     * Each query can be defined as an `action()` or `select()` helper.
     * The returned array preserves the order and types of the input queries.
     *
     * @template T - Tuple of transaction queries.
     * @param queries - Array of SQL queries to execute.
     * @param database - Optional database name to connect to.
     *
     * @returns A promise resolving to an array containing:
     * - `{ type: 'action', affectedRows: number }` for action queries.
     * - `{ type: 'select', data: T[] }` for select queries, where `T` is the
     *   generic type defined in the corresponding `select<T>()` helper.
     *
     * @throws {ODBCError} If a query fails or the transaction cannot be completed.
     */
    transaction<const T extends readonly ITransactionQuery[]>(queries: T, database?: string): Promise<{
        [K in keyof T]: TransactionResult<T[K]>;
    }>;
    select<TTableA extends object = {}, TTableB extends object = {}, TResult extends object = {}>({ columns, table, database, where, join, options, }: ISelect<TTableA, TTableB>): Promise<TResult>;
    insert<T extends object>({ data, database, table, replace, }: IInsert<T>): Promise<IDMResult>;
    insertMultiple<T extends object>({ data, table, database, model, replace, }: IInsertMultiple<T>): Promise<unknown>;
    update<T extends object>({ data, table, database, where, }: IUpdate<T>): Promise<IDMResult>;
    delete({ table, database, where }: IDelete): Promise<IDMResult>;
    aggregateFunction<TTableA extends object = {}, TResult extends object = {}, TTableB extends object = {}>({ fn, column, table, database, where, groupBy, alias, distinct, expression, join, }: IAggregateFunctions<TTableA, TTableB>): Promise<TResult>;
    getPaginated<TResult extends object = {}, TTableA extends object = {}, TTableB extends object = {}>({ page, perPage, totalPagesError, order, ...rest }: IPaginated): Promise<IPaginatedResponse<TResult>>;
}
export {};
