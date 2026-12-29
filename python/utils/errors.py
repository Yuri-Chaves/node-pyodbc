def handle_error(ex):
  error_message = str(ex).lower()

  errors = {
    "number of connections exceeds user license": {
      "code": "NUMBER_OF_CONNECTIONS",
      "message": "Number of connections exceeds user license",
    },
    "unique key violation": {
      "code": "UNIQUE_KEY_VIOLATION",
      "message": "Unique key violation",
    }
  }

  for key, error in errors.items():
    if key in error_message:
      return {
        **error,
        "details": str(ex)
      }

  return {
      "code": "QUERY_EXECUTION_ERROR",
      "message": "Error while processing query",
      "details": str(ex)
  }
