import base64
import json

from datetime import date, time, datetime
from decimal import Decimal

def serialize_rows(rows, description) :
  columns = [column[0] for column in description]
  result = []
  for row in rows:
    row_dict = dict(zip(columns, row))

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
        row_dict[key] = base64.b64encode(
          bytes(value)
        ).decode('ascii')

      elif isinstance(value, str):
        val_strip = value.strip()

        if val_strip.startswith(("{", "[")):
          try:
            row_dict[key] = json.loads(value)
          except json.JSONDecodeError:
            pass
    result.append(row_dict)

  return result
