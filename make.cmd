@echo off
REM MyApp - Build & Test Commands (Windows Batch)
REM This file provides Make-like functionality for Windows

setlocal enabledelayedexpansion

if "%1"=="" goto help
if /i "%1"=="help" goto help
if /i "%1"=="install" goto install
if /i "%1"=="setup" goto setup
if /i "%1"=="quality" goto quality
if /i "%1"=="quality-fix" goto quality-fix
if /i "%1"=="fix" goto quality-fix
if /i "%1"=="lint" goto lint
if /i "%1"=="lint-fix" goto lint-fix
if /i "%1"=="format" goto format
if /i "%1"=="format-check" goto format-check
if /i "%1"=="type-check" goto type-check
if /i "%1"=="test" goto test
if /i "%1"=="test-watch" goto test-watch
if /i "%1"=="test-coverage" goto test-coverage
if /i "%1"=="acceptance" goto acceptance
if /i "%1"=="acceptance-ui" goto acceptance-ui
if /i "%1"=="acceptance-headed" goto acceptance-headed
if /i "%1"=="acceptance-debug" goto acceptance-debug
if /i "%1"=="test-all" goto test-all
if /i "%1"=="android" goto android
if /i "%1"=="android-build" goto android-build
if /i "%1"=="build" goto android-build
if /i "%1"=="build-check" goto build-check
if /i "%1"=="check" goto quality
if /i "%1"=="prebuild" goto prebuild
if /i "%1"=="pr-check" goto pr-check
if /i "%1"=="dev" goto dev
if /i "%1"=="full-check" goto full-check
if /i "%1"=="clean" goto clean
if /i "%1"=="start" goto start
if /i "%1"=="info" goto info
if /i "%1"=="version" goto version

goto help

:help
echo.
echo ================================
echo MyApp - Build ^& Test Commands
echo ================================
echo.
echo Usage: make.cmd [command]
echo.
echo Quality Checks:
echo   help              Show this help message
echo   quality           Run all quality checks
echo   quality-fix       Fix all quality issues
echo   lint              Run ESLint
echo   lint-fix          Fix ESLint issues
echo   format            Format code with Prettier
echo   format-check      Check Prettier formatting
echo   type-check        Check TypeScript types
echo.
echo Tests:
echo   test              Run Jest unit tests
echo   test-watch        Run Jest in watch mode
echo   test-coverage     Run Jest with coverage
echo   acceptance        Run Playwright tests
echo   test-all          Run all tests
echo.
echo Build:
echo   android           Build and run on Android
echo   android-build     Build Android APK
echo   build-check       Check Android build
echo.
echo Workflows:
echo   check             Run all quality checks
echo   prebuild          Complete pre-build check
echo   pr-check          Check if ready for PR
echo   dev               Quick check during dev
echo   full-check        Complete check with build
echo.
echo Setup:
echo   install           Install dependencies
echo   setup             Setup dev environment
echo.
echo Other:
echo   clean             Clean build artifacts
echo   start             Start Metro bundler
echo   info              Show project info
echo   version           Show version info
echo.
goto end

:install
cls
echo [*] Installing dependencies...
call npm install
if errorlevel 1 (
    color 4
    echo [!] Installation failed
    color 7
    exit /b 1
)
color 2
echo [+] Dependencies installed
color 7
goto end

:setup
cls
echo [*] Setting up development environment...
call npm install
call npx husky install
color 2
echo [+] Development environment ready
color 7
goto end

:quality
cls
echo [*] Running quality checks...
echo [*] Running ESLint...
call npm run lint
if errorlevel 1 (
    color 4
    echo [!] ESLint failed
    color 7
    exit /b 1
)
echo [*] Checking Prettier formatting...
call npm run format:check
if errorlevel 1 (
    color 4
    echo [!] Prettier formatting issues
    color 7
    exit /b 1
)
echo [*] Checking TypeScript...
call npm run type-check
if errorlevel 1 (
    color 4
    echo [!] TypeScript errors
    color 7
    exit /b 1
)
color 2
echo [+] All quality checks passed
color 7
goto end

:quality-fix
cls
echo [*] Fixing quality issues...
echo [*] Fixing ESLint issues...
call npm run lint:fix
echo [*] Formatting with Prettier...
call npm run format
color 2
echo [+] Quality issues fixed
color 7
goto end

:lint
cls
echo [*] Running ESLint...
call npm run lint
goto end

:lint-fix
cls
echo [*] Fixing ESLint issues...
call npm run lint:fix
goto end

:format
cls
echo [*] Formatting with Prettier...
call npm run format
goto end

:format-check
cls
echo [*] Checking Prettier formatting...
call npm run format:check
goto end

:type-check
cls
echo [*] Checking TypeScript...
call npm run type-check
goto end

:test
cls
echo [*] Running Jest tests...
call npm run test -- --passWithNoTests
goto end

:test-watch
cls
echo [*] Running Jest tests (watch mode)...
call npm run test:watch
goto end

:test-coverage
cls
echo [*] Running Jest tests with coverage...
call npm run test:coverage
goto end

:acceptance
cls
echo [*] Running Playwright tests...
call npm run test:acceptance
goto end

:acceptance-ui
cls
echo [*] Running Playwright tests (UI mode)...
call npm run test:acceptance:ui
goto end

:acceptance-headed
cls
echo [*] Running Playwright tests (headed mode)...
call npm run test:acceptance:headed
goto end

:acceptance-debug
cls
echo [*] Running Playwright tests (debug mode)...
call npm run test:acceptance:debug
goto end

:test-all
cls
echo [*] Running all tests...
echo [*] Unit tests...
call npm run test:coverage
if errorlevel 1 (
    color 4
    echo [!] Unit tests failed
    color 7
    exit /b 1
)
echo [*] Acceptance tests...
call npm run test:acceptance
if errorlevel 1 (
    color 4
    echo [!] Acceptance tests failed
    color 7
    exit /b 1
)
color 2
echo [+] All tests passed
color 7
goto end

:android
cls
echo [*] Building and running on Android...
call npm run android
goto end

:android-build
cls
echo [*] Building Android APK...
call npm run android:build
goto end

:build-check
cls
echo [*] Checking Android build...
call npm run android:build:check
goto end

:prebuild
cls
echo [*] Running pre-build checks...
echo [*] Quality checks...
call npm run quality
if errorlevel 1 (
    color 4
    echo [!] Quality checks failed
    color 7
    exit /b 1
)
echo [*] Tests...
call npm run test:all
if errorlevel 1 (
    color 4
    echo [!] Tests failed
    color 7
    exit /b 1
)
echo [*] Building Android...
call npm run android:build
if errorlevel 1 (
    color 4
    echo [!] Android build failed
    color 7
    exit /b 1
)
color 2
echo [+] Pre-build checks complete
color 7
goto end

:pr-check
cls
echo [*] Running PR checks...
echo [*] Quality checks (ESLint, Prettier, TypeScript)...
call npm run quality
if errorlevel 1 (
    color 4
    echo [!] Quality checks failed
    color 7
    exit /b 1
)
echo [*] Unit tests (Jest)...
call npm run test:coverage
if errorlevel 1 (
    color 4
    echo [!] Unit tests failed
    color 7
    exit /b 1
)
echo [*] Acceptance tests (Playwright)...
call npm run test:acceptance
if errorlevel 1 (
    color 4
    echo [!] Acceptance tests failed
    color 7
    exit /b 1
)
echo [*] Android build check...
call npm run android:build:check
if errorlevel 1 (
    color 4
    echo [!] Android build check failed
    color 7
    exit /b 1
)
color 2
echo [+] Code ready for PR
color 7
goto end

:dev
cls
echo [*] Running dev checks...
echo [*] Lint...
call npm run lint
if errorlevel 1 (
    color 4
    echo [!] Lint failed
    color 7
    exit /b 1
)
echo [*] Tests...
call npm run test -- --passWithNoTests
color 2
echo [+] Dev check complete
color 7
goto end

:full-check
cls
echo [*] Running full check...
echo [*] Quality checks...
call npm run quality
if errorlevel 1 (
    color 4
    echo [!] Quality checks failed
    color 7
    exit /b 1
)
echo [*] Tests...
call npm run test:all
if errorlevel 1 (
    color 4
    echo [!] Tests failed
    color 7
    exit /b 1
)
echo [*] Android build...
call npm run android:build
if errorlevel 1 (
    color 4
    echo [!] Android build failed
    color 7
    exit /b 1
)
color 2
echo [+] Full check complete
color 7
goto end

:clean
cls
echo [*] Cleaning artifacts...
if exist build rmdir /s /q build
if exist dist rmdir /s /q dist
if exist coverage rmdir /s /q coverage
color 2
echo [+] Cleaned
color 7
goto end

:start
cls
echo [*] Starting Metro bundler...
call npm start
goto end

:info
cls
echo ================================
echo MyApp - Project Information
echo ================================
echo.
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo Node: %NODE_VERSION%
echo npm: %NPM_VERSION%
echo.
echo Available tools:
echo   [+] ESLint
echo   [+] Prettier
echo   [+] TypeScript
echo   [+] Jest
echo   [+] Playwright
echo.
goto end

:version
cls
echo Makefile.cmd Version: 1.0
for /f "tokens=*" %%i in ('node --version') do echo Node: %%i
for /f "tokens=*" %%i in ('npm --version') do echo npm: %%i
echo.
goto end

:end
endlocal
