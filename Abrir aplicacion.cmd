@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
    echo No se encontro npm. Instala Node.js LTS y vuelve a abrir este archivo.
    pause
    exit /b 1
)
if not exist "%~dp0node_modules\vite\bin\vite.js" (
    echo Instalando las dependencias de la aplicacion...
    call npm.cmd ci
    if errorlevel 1 (
        echo No se pudieron instalar las dependencias.
        pause
        exit /b 1
    )
)
start "ESPA Matematicas - servidor" "%ComSpec%" /k ""%~dp0Servidor web.cmd""
timeout /t 5 /nobreak >nul
start "" "http://127.0.0.1:5173"
endlocal

