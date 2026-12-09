import sys
import json
import pyodbc # type: ignore
from datetime import date, time, datetime
from decimal import Decimal
import base64

def fetch(connectionString, query):
  try:
    conn = pyodbc.connect(connectionString)
    cursor = conn.cursor()
    cursor.execute(query)
    if query.lower().startswith(('create', 'update', 'delete', 'insert')):
      if not conn.autocommit:
        conn.commit()
      print(json.dumps({
        "code": "SUCCESS",
        "message": f"Successfully executed query: {query}",
        "details": f"{cursor.rowcount} row(s) affected"
      }))
      sys.exit(0)
    rows = cursor.fetchall()
    conn.close()
    result = []
    for row in rows:
      row_dict = dict(zip([column[0] for column in cursor.description], row))
      for key, value in row_dict.items():
        if isinstance(value, datetime):
          row_dict[key] = value.strftime('%Y-%m-%d %H:%M:%S')
        elif isinstance(value, date):
          row_dict[key] = value.strftime('%Y-%m-%d')
        elif isinstance(value, time):
          row_dict[key] = value.strftime('%H:%M:%S')
        elif isinstance(value, Decimal):
          row_dict[key] = float(value)
        elif isinstance(value, (bytes, bytearray, memoryview)):
          row_dict[key] = base64.b64encode(bytes(value)).decode('ascii')
        elif isinstance(value, str):
          val_strip = value.strip()
          if val_strip.startswith("{") or val_strip.startswith("["):
            try:
              json_value = json.loads(value)
              row_dict[key] = json_value
            except json.JSONDecodeError:
              pass
      result.append(row_dict)

    print(json.dumps(result, ensure_ascii=False))
  except Exception as ex:
    if "number of connections exceeds user license" in str(ex):
      print(json.dumps({
        "code": "NUMBER_OF_CONNECTIONS",
        "message": "Number of connections exceeds user license",
        "details": str(ex)
      }), flush=True)
      sys.exit(1)
    if "unique key violation" in str(ex):
      print(json.dumps({
        "code": "UNIQUE_KEY_VIOLATION",
        "message": "Unique key violation",
        "details": str(ex)
      }), flush=True)
      sys.exit(1)
    print(json.dumps({
      "code": "QUERY_EXECUTION_ERROR",
      "message": "Error while processing query",
      "details": str(ex)
    }), flush=True)
    sys.exit(1)

if __name__ == '__main__':
  try:
    args = json.loads(sys.stdin.read())
    connectionString = args['connectionString']
    query = args['query']
    fetch(connectionString, query)
  except json.JSONDecodeError as ex:
    print(json.dumps({
      "code": "INVALID_INPUT",
      "message": "Error while reading input as JSON",
      "details": str(ex)
    }), flush=True)
    sys.exit(1)
  except Exception as ex:
    print(json.dumps({
      "code": "UNEXPECTED_ERROR",
      "message": "An unexpected error occurred during input processing",
      "details": str(ex)
    }), flush=True)
    sys.exit(1)
