# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Breaking changes (upcoming)

- The library syntax will be updated to use a **builder pattern**.
  The current object-based syntax will be **deprecated and removed** in a future release.

## [0.8.0] - 2026-12-30

### Added

- Added transaction support for executing multiple SQL statements within a single database transaction.
- Added `action()` and `select<T>()` helpers to define and type transaction queries.
- Added typed transaction results, preserving the order and type of each query result.

### Improved

- Improved transaction error handling with automatic rollback on failure.

## [0.7.0] - 2025-09-09

### Added

- Support for `JOIN` clauses in `aggregateFunction` function.

## [0.6.2] - 2025-09-02

### Fixed

- Partial revert of 0.6.1 changes to fix `Object of type [...] is not JSON serializable` error.

## [0.6.1] - 2025-09-02

### Fixed

- Error while processing numerical strings, now it will keep the string as it is.

## [0.6.0] - 2025-07-21

### Added

- Error code `INDEX_OUT_OF_RANGE`
- getPaginated function

### Fixed

- Syntax error in `order`

## [0.5.1] - 2025-06-20

### Added

- Export `ODBCError` class

## [0.5.0] - 2025-06-18

### Added

- Error code `UNIQUE_KEY_VIOLATION`

## [0.4.0] - 2025-04-14

### Changed

- Change the `on` property of the `join` object to enable nesting logical conditions to construct clauses.

## [0.3.1] - 2025-04-09

### Fixed

- Error while processing query, missing parenthesis around the values

## [0.3.0] - 2025-03-21

### Changed

- Restricted the `insert` to only insert one value.

### Added

- Insert multiple values function (`insertMultiple`) to insert multiple values at once.

## [0.2.1] - 2025-02-19

### Fixed

- Enable array in `groupBy`
- Aggregate function error ('SyntaxError: Unexpected token S in JSON at position 0')

## [0.2.0] - 2025-02-18

### Added

- Aggregate Functions
  - Min()
  - Max()
  - Count()
  - Sum()
  - Avg()

### Fixed

- Join feature in select function

## [0.1.0] - 2025-02-17

### Added

- First experimental version of the library.
- Client class
- Error class
- Base ODBC connection using Python ([pyodbc](https://github.com/mkleehammer/pyodbc))
- Query function
- Basic DML functions
  - Delete
  - Insert
  - Select
  - Update
- Types definition
