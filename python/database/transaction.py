from database.connection import connect
from utils.serializers import serialize_rows

def fetch_transaction(connection_string, queries):
  conn = None
  results = []

  try:
    conn = connect(connection_string)
    cursor = conn.cursor()

    for query in queries:
      cursor.execute(query)

      if cursor.description is not None:
        rows = cursor.fetchall()

        results.append({
          "type": "select",
          "data": serialize_rows(rows, cursor.description)
        })
      else:
        results.append({
          "type": "action",
          "affectedRows": cursor.rowcount
        })

    conn.commit()

    return results
  except Exception:
    if conn:
      conn.rollback()

    raise
  finally:
    if conn:
      conn.close()
