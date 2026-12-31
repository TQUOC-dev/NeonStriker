@echo off
cd /d "%~dp0"
set PY="C:\Users\LOQ\AppData\Local\Python\pythoncore-3.15-64\python.exe"
if exist %PY% (
  start "" http://127.0.0.1:8780
  %PY% "%~dp0scripts\dev-server.py" 8780
) else (
  start "" http://127.0.0.1:8780
  python "%~dp0scripts\dev-server.py" 8780
)
