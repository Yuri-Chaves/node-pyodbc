import { IActionQuery, ISelectQuery } from "../interfaces";

export const action = (query: string): IActionQuery => ({
  type: "action",
  query,
});

export const select = <T>(query: string): ISelectQuery<T> => ({
  type: "select",
  query,
});
