from database.connection import connect
from utils.serializers import serialize_rows

def fetch_query(connection_string, query):
  conn = None

  try:
    conn = connect(connection_string)
    cursor = conn.cursor()

    cursor.execute(query)

    if cursor.description is not None:
      rows = cursor.fetchall()
      result = serialize_rows(rows, cursor.description)
    else:
      result = {
        "code": "SUCCESS",
        "message": f"Successfully executed query: {query}",
        "details": f"{cursor.rowcount} row(s) affected"
      }

    conn.commit()

    return result

  except Exception:
    if conn:
      conn.rollback()
    raise
  finally:
    if conn:
      conn.close()
