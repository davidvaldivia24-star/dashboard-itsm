@echo off
echo Arrancando Dashboard ITSM...
cd /d "%~dp0"
docker-compose up -d
echo Esperando que los servicios arranquen...
timeout /t 10 /nobreak
echo Abriendo navegador...
start "" "http://localhost"
start "" "http://localhost:3000"
start "" "http://localhost:8080"
start "" "http://localhost:4000/health"
echo.
echo Todos los servicios arrancados.
pause