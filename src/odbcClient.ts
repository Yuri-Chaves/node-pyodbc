import { spawn } from "node:child_process";
import path from "node:path";
import type {
  IActionResult,
  IAggregateFunctions,
  IDMResult,
  IDelete,
  IInsert,
  IInsertMultiple,
  IODBCDNSConfig,
  IODBCNoDNSConfig,
  IPaginated,
  IPaginatedResponse,
  IQuery,
  ISelect,
  ISelectQuery,
  ISelectedResult,
  ITransactionQuery,
  IUpdate,
  TKeyOfValue,
  TODBCErrorCode,
} from "./interfaces";
import { ODBCError } from "./odbcError";
import { utils } from "./odbcUtils";

type IQueryArgs =
  | {
      connectionString: string;
      query: string;
      operation: "query";
    }
  | {
      connectionString: string;
      queries: Array<string>;
      operation: "transaction";
    };

type TODBCConfig = IODBCDNSConfig | IODBCNoDNSConfig;

type TransactionResult<T> =
  T extends ISelectQuery<infer R> ? ISelectedResult<R> : IActionResult;

export class ODBCClient {
  private config: TODBCConfig;
  private pythonPath: string;

  constructor(config: IODBCDNSConfig, pythonPath?: string);
  constructor(config: IODBCNoDNSConfig, pythonPath?: string);

  constructor(connectionConfig: TODBCConfig, pythonPath = "python3") {
    this.config = connectionConfig;
    this.pythonPath = pythonPath;
  }

  async query<T>({ query, database }: IQuery): Promise<T> {
    try {
      const data: T = await new Promise<T>((resolve, reject) => {
        const queryScript = path.join(
          __dirname,
          "..",
          "..",
          "python",
          "main.py",
        );
        let args: IQueryArgs;
        if ("dns" in this.config) {
          args = {
            connectionString: `DNS=${this.config.dns};UID=${this.config.user};PWD=${this.config.password};`,
            query,
            operation: "query",
          };
        } else {
          args = {
            connectionString: `DRIVER=${this.config.driver};SERVER=${
              this.config.server
            };DATABASE=${database || this.config.database};UID=${
              this.config.user
            };PWD=${this.config.password};`,
            query,
            operation: "query",
          };
        }
        let output = "";
        let err = "";

        const process = spawn(this.pythonPath, [queryScript]);

        process.stdin.write(JSON.stringify(args));
        process.stdin.end();

        process.stdout.on("data", (chunk) => {
          output += chunk.toString();
        });

        process.stderr.on("data", (chunk) => {
          console.error("stderr", chunk.toString());
          err += chunk.toString();
        });

        process.on("close", (code) => {
          if (code !== 0) {
            if (err) {
              reject(new Error(err));
            } else {
              const error = JSON.parse(output) as {
                code: TODBCErrorCode;
                message: string;
                details: string;
              };
              reject(
                new ODBCError(error.message, error.code, error.details, query),
              );
            }
          }
          try {
            const result = JSON.parse(output.trim());
            if (Array.isArray(result)) {
              if (result.length > 1) {
                resolve(result as T);
              }
              resolve(result[0]);
            }
            resolve(result);
          } catch (err) {
            reject(
              new ODBCError(
                "Invalid JSON output from query",
                "INVALID_OUTPUT",
                `${err}`,
                query,
              ),
            );
          }
        });
      });

      return data;
    } catch (error) {
      if (error instanceof ODBCError) {
        console.error(
          `\x1b[36;15;1m${error.name}\n\x1b[0m\x1b[31;19;1m[${error.code}]\x1b[0m\n`,
        );
      }
      throw error;
    }
  }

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
  async transaction<const T extends readonly ITransactionQuery[]>(
    queries: T,
    database?: string,
  ): Promise<{
    [K in keyof T]: TransactionResult<T[K]>;
  }> {
    try {
      const data = await new Promise<{
        [K in keyof T]: TransactionResult<T[K]>;
      }>((resolve, reject) => {
        const queryScript = path.join(
          __dirname,
          "..",
          "..",
          "python",
          "main.py",
        );
        let args: IQueryArgs;
        const _queries = queries.map(({ query }) => query);
        if ("dns" in this.config) {
          args = {
            operation: "transaction",
            connectionString: `DNS=${this.config.dns};UID=${this.config.user};PWD=${this.config.password};`,
            queries: _queries,
          };
        } else {
          args = {
            operation: "transaction",
            connectionString: `DRIVER=${this.config.driver};SERVER=${
              this.config.server
            };DATABASE=${database || this.config.database};UID=${
              this.config.user
            };PWD=${this.config.password};`,
            queries: _queries,
          };
        }
        let output = "";
        let err = "";

        const process = spawn(this.pythonPath, [queryScript]);

        process.stdin.write(JSON.stringify(args));
        process.stdin.end();

        process.stdout.on("data", (chunk) => {
          output += chunk.toString();
        });

        process.stderr.on("data", (chunk) => {
          console.error("stderr", chunk.toString());
          err += chunk.toString();
        });

        process.on("close", (code) => {
          if (code !== 0) {
            if (err) {
              reject(new Error(err));
            } else {
              const error = JSON.parse(output) as {
                code: TODBCErrorCode;
                message: string;
                details: string;
              };
              reject(
                new ODBCError(
                  error.message,
                  error.code,
                  error.details,
                  queries.join("\n"),
                ),
              );
            }
          }
          try {
            const result = JSON.parse(output.trim());
            return resolve(result);
          } catch (err) {
            reject(
              new ODBCError(
                "Invalid JSON output from query",
                "INVALID_OUTPUT",
                `${err}`,
                queries.join("\n"),
              ),
            );
          }
        });
      });

      return data;
    } catch (error) {
      if (error instanceof ODBCError) {
        console.error(
          `\x1b[36;15;1m${error.name}\n\x1b[0m\x1b[31;19;1m[${error.code}]\x1b[0m\n`,
        );
      }
      throw error;
    }
  }

  async select<
    TTableA extends object = {},
    TTableB extends object = {},
    TResult extends object = {},
  >({
    columns,
    table,
    database,
    where,
    join,
    options,
  }: ISelect<TTableA, TTableB>): Promise<TResult> {
    let query = "SELECT ";
    if (join) {
      query += utils.mountSelectString(columns, table);
      if (join.columns) {
        query += `, ${utils.mountSelectString(join.columns, join.table)}`;
      }
      query += ` FROM ${table} ${join.type || "INNER"} JOIN ${
        join.database ? join.database + ":" : ""
      }${join.table} ON `;
      query += utils.mountOnString(join.on, table, join.table);
    } else {
      query += `${utils.mountSelectString(columns, table)} FROM ${table}`;
    }
    if (where) {
      query += ` WHERE ${where
        .split(" ")
        .filter((word) => word.toLowerCase() !== "where")
        .join(" ")}`;
    }
    if (options?.order) {
      query += ` ORDER BY ${options.order.columns} ${options.order.direction}`;
    }
    if (options?.limit) {
      query += ` LIMIT ${options.limit}`;
    }
    if (options?.offset) {
      query += ` OFFSET ${options.offset}`;
    }

    return this.query({ query, database });
  }
  async insert<T extends object>({
    data,
    database,
    table,
    replace = false,
  }: IInsert<T>): Promise<IDMResult> {
    let query = "";
    try {
      if (Array.isArray(data)) {
        throw new ODBCError(
          "If you are trying to insert multiple values, please use `insertMultiple` instead",
          "INVALID_INPUT",
        );
      }
      const columnNames = Object.entries(data)
        .filter(([_, value]) => value !== undefined)
        .map((value) => {
          return value[0];
        });
      const columnValues: Array<string> = [];
      Object.entries(data)
        .filter(([_, value]) => value !== undefined)
        .map((value) => {
          if (typeof value[1] === "string") {
            columnValues.push(`'${value[1]}'`);
          } else if (typeof value[1] === "object") {
            columnValues.push(`'${JSON.stringify(value[1])}'`);
          } else {
            columnValues.push(value[1]);
          }
        });
      query = `INSERT${
        (replace && " OR REPLACE") || ""
      } INTO ${table}(${columnNames.join(", ")}) VALUES (${columnValues.join(
        ", ",
      )});`;
    } catch (error) {
      throw new ODBCError(
        "Error while creating the query",
        "INVALID_INPUT",
        `${error}`,
      );
    }

    return this.query({ query, database });
  }

  async insertMultiple<T extends object>({
    data,
    table,
    database,
    model = "MULTIPLE_VALUES",
    replace,
  }: IInsertMultiple<T>) {
    if (!Array.isArray(data)) {
      throw new ODBCError(
        "If you are not trying to insert multiple values, please use `insert` instead",
        "INVALID_INPUT",
      );
    }
    const query = utils.mountMultipleInsertString(table, data, model, replace);

    return this.query({ query, database });
  }

  async update<T extends object>({
    data,
    table,
    database,
    where,
  }: IUpdate<T>): Promise<IDMResult> {
    let query = "";
    try {
      const setString = Object.entries(data)
        .filter(([_, value]) => value !== undefined)
        .map((value) => {
          let str = "";
          if (typeof value[1] === "string") {
            str = `${value[0]} = '${value[1]}'`;
          } else if (typeof value[1] === "object") {
            str = `${value[0]} = '${JSON.stringify(value[1])}'`;
          } else {
            str = `${value[0]} = ${value[1]}`;
          }
          return str;
        })
        .join(", ");
      query = `UPDATE ${table} SET ${setString}${
        (where && ` WHERE ${where}`) || ""
      }`;
    } catch (error) {
      throw new ODBCError(
        "Error while creating the query",
        "INVALID_INPUT",
        `${error}`,
      );
    }
    return this.query({ query, database });
  }

  async delete({ table, database, where }: IDelete): Promise<IDMResult> {
    let query = "";
    try {
      query = `DELETE FROM ${table}${(where && ` WHERE ${where}`) || ""};`;
    } catch (error) {
      throw new ODBCError(
        "Error while creating the query",
        "INVALID_INPUT",
        `${error}`,
      );
    }
    return this.query({ query, database });
  }

  async aggregateFunction<
    TTableA extends object = {},
    TResult extends object = {},
    TTableB extends object = {},
  >({
    fn,
    column,
    table,
    database,
    where,
    groupBy,
    alias,
    distinct,
    expression,
    join,
  }: IAggregateFunctions<TTableA, TTableB>): Promise<TResult> {
    let query = "";
    try {
      query += "SELECT ";
      query += fn;
      query += distinct && fn === "COUNT" ? " (DISTINCT " : " (";
      if (join) {
        query +=
          column === "*"
            ? "*"
            : utils.mountSelectString(column as string | Array<string>, table);
        if (join.columns) {
          query += `, ${utils.mountSelectString(join.columns, join.table)}`;
        }
        query += expression && fn === "SUM" ? ` ${expression}` : "";
        query += alias ? `) AS ${alias}` : ")";
        query += ` FROM ${table} ${join.type || "INNER"} JOIN ${
          join.database ? join.database + ":" : ""
        }${join.table} ON `;
        query += utils.mountOnString(join.on, table, join.table);
      } else {
        query += column.toString();
        query += expression && fn === "SUM" ? ` ${expression}` : "";
        query += alias ? `) AS ${alias}` : ")";
        query += ` FROM ${table}`;
      }
      query += where ? ` WHERE ${where}` : "";
      query += groupBy ? ` GROUP BY ${groupBy.join(", ").toString()}` : "";
      query += ";";
    } catch (error) {
      throw new ODBCError(
        "Error while creating the query",
        "INVALID_INPUT",
        `${error}`,
        query,
      );
    }

    return this.query({ query, database });
  }

  async getPaginated<
    TResult extends object = {},
    TTableA extends object = {},
    TTableB extends object = {},
  >({
    page = 1,
    perPage = 25,
    totalPagesError = "Page not found",
    order,
    ...rest
  }: IPaginated): Promise<IPaginatedResponse<TResult>> {
    if (page < 1) {
      throw new ODBCError(
        "Page number must be greater than 0",
        "INVALID_INPUT",
      );
    }
    const offset = (page - 1) * perPage;

    const count = await this.aggregateFunction<{}, { COUNT: number }>({
      column: "*",
      fn: "COUNT",
      table: rest.table,
      database: rest.database,
      where: rest.where,
      alias: "COUNT",
    }).then((result) => result.COUNT);

    const totalPages = Math.ceil(count / perPage);

    if (page > totalPages) {
      if (totalPages === 0) {
        return {
          meta: {
            currentPage: page,
            dataLength: 0,
            hasNextPage: false,
            hasPreviousPage: false,
            lastPage: totalPages,
            nextPageUrl: null,
            perPage: perPage,
            previousPageUrl: null,
            total: count,
          },
          data: [],
        };
      }
      throw new ODBCError(totalPagesError, "INDEX_OUT_OF_RANGE");
    }

    const items = await this.select<TTableA, TTableB, TResult>({
      columns: rest.columns as Array<TKeyOfValue<TTableA>> | "*",
      database: rest.database,
      table: rest.table,
      where: rest.where,
      options: {
        limit: perPage,
        offset,
        order,
      },
    }).then((result) => {
      if (!result) return [];
      if (Array.isArray(result)) {
        return result;
      }
      return [result];
    });

    const hasNextPage = +page < totalPages;
    const hasPreviousPage = +page > 1;

    return {
      meta: {
        currentPage: page,
        dataLength: items.length,
        hasNextPage,
        hasPreviousPage,
        lastPage: totalPages,
        nextPageUrl: hasNextPage ? `?page=${+page + 1}` : null,
        perPage,
        previousPageUrl: hasPreviousPage ? `?page=${+page - 1}` : null,
        total: count,
      },
      data: items,
    };
  }
}
