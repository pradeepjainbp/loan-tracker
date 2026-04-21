@echo off
echo.
echo === Loan Tracker Deploy ===
echo.

echo [1/4] Building Expo web export...
cd /d "C:\Users\PradeepJain\AppsIcreated\Loan-Tracker\app-src"
call npx expo export --platform web
if errorlevel 1 (
    echo BUILD FAILED. Aborting.
    pause
    exit /b 1
)

echo.
echo [2/4] Copying to website folder...
powershell -Command "Copy-Item -Path 'C:\Users\PradeepJain\AppsIcreated\Loan-Tracker\app-src\dist\*' -Destination 'C:\Users\PradeepJain\My Apps\pradeepjainbp website\loans-app' -Recurse -Force"
if errorlevel 1 (
    echo COPY FAILED. Aborting.
    pause
    exit /b 1
)

echo.
echo [3/4] Committing to git...
cd /d "C:\Users\PradeepJain\My Apps\pradeepjainbp website"
git add loans-app/
git commit -m "Rebuild Loan Tracker"
if errorlevel 1 (
    echo Nothing to commit or commit failed.
)

echo.
echo [4/4] Pushing to GitHub (Cloudflare will auto-deploy)...
git push
if errorlevel 1 (
    echo PUSH FAILED.
    pause
    exit /b 1
)

echo.
echo === Deploy complete! ===
echo Cloudflare will deploy in ~1 minute.
echo.
pause
