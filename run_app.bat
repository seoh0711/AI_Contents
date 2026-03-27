@echo off
setlocal
chcp 65001 > nul

echo ========================================================
echo  AI 콘텐츠 팩토리 배포 서버 실행 도구
echo ========================================================
echo.

:: Python 설치 확인
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [오류] Python이 설치되어 있지 않습니다.
    echo Python을 설치하거나, 이 폴더를 웹 서버에 올려주세요.
    echo.
    pause
    exit /b
)

:: 로컬 IP 주소 확인 (PowerShell 사용)
for /f "tokens=*" %%a in ('powershell -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike '*Loopback*' -and $_.InterfaceAlias -notlike '*vEthernet*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1"') do set LOCAL_IP=%%a

if "%LOCAL_IP%"=="" set LOCAL_IP=localhost

echo [안내] 서버가 실행되면 아래 주소를 동료들에게 공유하세요.
echo.
echo      👉 http://%LOCAL_IP%:8000
echo.
echo (자신은 http://localhost:8000 으로도 접속 가능합니다)
echo.
echo ========================================================
echo 서버 실행 중... (창을 닫으면 서버가 종료됩니다)
echo.

:: 브라우저 자동 실행 (잠시 대기 후 실행)
start "" "http://localhost:8000"

:: 루트에서 서버 실행 (apps/index.html 및 shared/ 경로 모두 접근 가능)
python -m http.server 8000
