import pyodbc # type: ignore

def connect(connection_string):
  return pyodbc.connect(connection_string)
