import sys
import json

from database.transaction import fetch_transaction
from database.query import fetch_query
from utils.errors import handle_error

if __name__ == '__main__':
  try:
    args = json.loads(sys.stdin.read())

    connection_string = args['connectionString']
    operation = args.get('operation', 'query')

    if operation == 'transaction':
      result = fetch_transaction(
        connection_string,
        args['queries']
      )
    else:
      result = fetch_query(
        connection_string,
        args['query']
      )

    print(json.dumps(result, ensure_ascii=False), flush=True)

  except json.JSONDecodeError as ex:
    print(json.dumps({
      "code": "INVALID_INPUT",
      "message": "Error while reading input as JSON",
      "details": str(ex)
    }), flush=True)
    sys.exit(1)

  except Exception as ex:
    print(json.dumps(handle_error(ex), ensure_ascii=False), flush=True)
    sys.exit(1)
