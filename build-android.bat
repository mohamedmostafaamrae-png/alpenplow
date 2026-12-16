@echo off
setlocal
cd /d "%~dp0"
set LOG=%~dp0build-log.txt
echo Alpenplow Android build > "%LOG%"
echo Log file: %LOG%
echo.

where node >nul 2>nul || (echo [ERROR] Node.js is not installed. Install Node 20+ from https://nodejs.org & goto :end)
where java >nul 2>nul || (echo [ERROR] Java JDK is not installed. Install JDK 17 or 21. & goto :end)
if "%ANDROID_HOME%"=="" if "%ANDROID_SDK_ROOT%"=="" (
  if exist "%LOCALAPPDATA%\Android\Sdk" (set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk) else (
    echo [ERROR] Android SDK not found. Install Android Studio, or set ANDROID_HOME.
    goto :end))

echo [1/4] npm install...
call npm install >> "%LOG%" 2>&1 || (echo [ERROR] npm install failed & goto :fail)
echo [2/4] building web...
call npm run build >> "%LOG%" 2>&1 || (echo [ERROR] web build failed & goto :fail)
echo [3/4] cap sync...
call npx cap sync android >> "%LOG%" 2>&1 || (echo [ERROR] cap sync failed & goto :fail)
echo [4/4] gradle assembleDebug (first run downloads a lot, be patient)...
cd android
call gradlew.bat assembleDebug >> "%LOG%" 2>&1 || (cd .. & echo [ERROR] gradle failed & goto :fail)
cd ..
echo.
echo DONE. APK: %~dp0android\app\build\outputs\apk\debug\app-debug.apk
start "" "%~dp0android\app\build\outputs\apk\debug"
goto :end

:fail
echo See the last lines of build-log.txt for details:
powershell -command "Get-Content '%LOG%' -Tail 25"

:end
echo.
pause
