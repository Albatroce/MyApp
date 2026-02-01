#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Build, test, and quality check automation for MyApp
    
.DESCRIPTION
    This script provides Make-like functionality for Windows PowerShell.
    Run 'make help' for a list of available commands.
    
.EXAMPLE
    .\make quality     # Run all quality checks
    .\make test        # Run all tests
    .\make prebuild    # Complete pre-build check
#>

param(
    [Parameter(Position = 0)]
    [string]$Command = "help",
    
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Arguments
)

# Color output helper
function Write-Color {
    param(
        [string]$Text,
        [System.ConsoleColor]$Color = "White"
    )
    Write-Host $Text -ForegroundColor $Color
}

# Success message
function Write-Success {
    Write-Color "[SUCCESS] $args" "Green"
}

# Error message
function Write-ErrorMsg {
    Write-Color "[ERROR] $args" "Red"
}

# Info message
function Write-Info {
    Write-Color "[INFO] $args" "Cyan"
}

# Warning message
function Write-WarningMsg {
    Write-Color "[WARNING] $args" "Yellow"
}

# Check command output and handle errors
function Invoke-Command {
    param(
        [string]$Script,
        [string]$Description = ""
    )
    
    if ($Description) {
        Write-Info $Description
    }
    
    Invoke-Expression $Script
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Command failed with exit code $LASTEXITCODE"
        exit 1
    }
}

# Main commands
switch ($Command.ToLower()) {
    "help" {
        Write-Color "================================" "Blue"
        Write-Color "MyApp - Build & Test Commands" "Blue"
        Write-Color "================================" "Blue"
        Write-Host ""
        Write-Host "Usage: .\make [command]"
        Write-Host ""
        Write-Color "Quality Checks:" "Cyan"
        Write-Host "  help              Show this help message"
        Write-Host "  quality           Run all quality checks (ESLint, Prettier, TypeScript)"
        Write-Host "  quality-fix       Fix all quality issues automatically"
        Write-Host "  fix               Alias for quality-fix"
        Write-Host "  lint              Run ESLint"
        Write-Host "  lint-fix          Fix ESLint issues automatically"
        Write-Host "  format            Format code with Prettier"
        Write-Host "  format-check      Check Prettier formatting"
        Write-Host "  type-check        Check TypeScript types"
        Write-Host ""
        Write-Color "Tests:" "Cyan"
        Write-Host "  test              Run Jest unit tests"
        Write-Host "  test-watch        Run Jest in watch mode"
        Write-Host "  test-coverage     Run Jest with coverage report"
        Write-Host "  acceptance        Run Playwright acceptance tests"
        Write-Host "  acceptance-ui     Run Playwright with UI"
        Write-Host "  acceptance-headed Run Playwright with visible browser"
        Write-Host "  acceptance-debug  Run Playwright in debug mode"
        Write-Host "  test-all          Run all tests (unit + acceptance)"
        Write-Host ""
        Write-Color "Build & Android:" "Cyan"
        Write-Host "  android           Build and run on Android"
        Write-Host "  android-build     Build Android APK (debug)"
        Write-Host "  build             Alias for android-build"
        Write-Host "  build-check       Check Android build compilation"
        Write-Host ""
        Write-Color "Complete Workflows:" "Cyan"
        Write-Host "  check             Run all quality checks"
        Write-Host "  prebuild          Complete pre-build check (quality + tests + build)"
        Write-Host "  pr-check          Check if code is ready for PR"
        Write-Host "  dev               Quick check during development"
        Write-Host "  full-check        Complete check including Android build"
        Write-Host ""
        Write-Color "Setup & Maintenance:" "Cyan"
        Write-Host "  install           Install dependencies"
        Write-Host "  setup             Setup development environment"
        Write-Host "  clean             Clean build artifacts"
        Write-Host "  start             Start Metro bundler"
        Write-Host ""
        Write-Color "Information:" "Cyan"
        Write-Host "  info              Show project information"
        Write-Host "  version           Show version information"
        Write-Host ""
        Write-Color "Examples:" "Yellow"
        Write-Host "  .\make quality       # Run all quality checks"
        Write-Host "  .\make fix           # Fix code automatically"
        Write-Host "  .\make test          # Run all tests"
        Write-Host "  .\make pr-check      # Ready for PR?"
        Write-Host "  .\make prebuild      # Complete pre-build"
        Write-Host ""
    }
    
    "install" {
        Write-Color "[*] Installing dependencies..." "Cyan"
        Invoke-Command "npm install"
        Write-Success "Dependencies installed"
    }
    
    "setup" {
        Write-Color "[*] Setting up development environment..." "Cyan"
        Invoke-Command "npm install"
        Invoke-Command "npx husky install"
        Write-Success "Development environment ready"
    }
    
    "quality" {
        Write-Color "[*] Running quality checks..." "Cyan"
        Write-Info "Running ESLint..."
        Invoke-Command "npm run lint"
        
        Write-Info "Checking Prettier formatting..."
        Invoke-Command "npm run format:check"
        
        Write-Info "Checking TypeScript..."
        Invoke-Command "npm run type-check"
        
        Write-Success "All quality checks passed"
    }
    
    { @("quality-fix", "fix") -contains $_ } {
        Write-Color "[*] Fixing quality issues..." "Cyan"
        Write-Info "Fixing ESLint issues..."
        Invoke-Command "npm run lint:fix"
        
        Write-Info "Formatting with Prettier..."
        Invoke-Command "npm run format"
        
        Write-Success "Quality issues fixed"
    }
    
    "lint" {
        Write-Color "[*] Running ESLint..." "Cyan"
        Invoke-Command "npm run lint"
    }
    
    "lint-fix" {
        Write-Color "[*] Fixing ESLint issues..." "Cyan"
        Invoke-Command "npm run lint:fix"
    }
    
    "format" {
        Write-Color "[*] Formatting with Prettier..." "Cyan"
        Invoke-Command "npm run format"
    }
    
    "format-check" {
        Write-Color "[CHECK] Checking Prettier formatting..." "Cyan"
        Invoke-Command "npm run format:check"
    }
    
    "type-check" {
        Write-Color "[*] Checking TypeScript..." "Cyan"
        Invoke-Command "npm run type-check"
    }
    
    "test" {
        Write-Color "[*] Running Jest tests..." "Cyan"
        Invoke-Command "npm run test -- --passWithNoTests"
    }
    
    "test-watch" {
        Write-Color "[*] Running Jest tests (watch mode)..." "Cyan"
        Invoke-Command "npm run test:watch"
    }
    
    "test-coverage" {
        Write-Color "[*] Running Jest tests with coverage..." "Cyan"
        Invoke-Command "npm run test:coverage"
    }
    
    "acceptance" {
        Write-Color "[*] Running Playwright tests..." "Cyan"
        Invoke-Command "npm run test:acceptance"
    }
    
    "acceptance-ui" {
        Write-Color "[*] Running Playwright tests (UI mode)..." "Cyan"
        Invoke-Command "npm run test:acceptance:ui"
    }
    
    "acceptance-headed" {
        Write-Color "[*] Running Playwright tests (headed mode)..." "Cyan"
        Invoke-Command "npm run test:acceptance:headed"
    }
    
    "acceptance-debug" {
        Write-Color "[*] Running Playwright tests (debug mode)..." "Cyan"
        Invoke-Command "npm run test:acceptance:debug"
    }
    
    "test-all" {
        Write-Color "[*] Running all tests..." "Cyan"
        Write-Info "Unit tests..."
        Invoke-Command "npm run test:coverage"
        
        Write-Info "Acceptance tests..."
        Invoke-Command "npm run test:acceptance"
        
        Write-Success "All tests passed"
    }
    
    "android" {
        Write-Color "[*] Building and running on Android..." "Cyan"
        Invoke-Command "npm run android"
    }
    
    { @("android-build", "build") -contains $_ } {
        Write-Color "[*] Building Android APK..." "Cyan"
        Invoke-Command "npm run android:build"
    }
    
    "build-check" {
        Write-Color "[*] Checking Android build..." "Cyan"
        Invoke-Command "npm run android:build:check"
    }
    
    "check" {
        Write-Color "[*] Running quality checks..." "Cyan"
        Invoke-Command "npm run quality"
    }
    
    "prebuild" {
        Write-Color "[*] Running pre-build checks..." "Cyan"
        Write-Info "Quality checks..."
        Invoke-Command "npm run quality"
        
        Write-Info "Tests..."
        Invoke-Command "npm run test:all"
        
        Write-Info "Building Android..."
        Invoke-Command "npm run android:build"
        
        Write-Success "Pre-build checks complete"
    }
    
    "pr-check" {
        Write-Color "[CHECK] Checking if code is ready for PR..." "Cyan"
        Write-Info "Quality checks (ESLint, Prettier, TypeScript)..."
        Invoke-Command "npm run quality"
        
        Write-Info "Unit tests (Jest)..."
        Invoke-Command "npm run test:coverage"
        
        Write-Info "Acceptance tests (Playwright)..."
        Invoke-Command "npm run test:acceptance"
        
        Write-Info "Android build check..."
        Invoke-Command "npm run android:build:check"
        
        Write-Success "Code ready for PR [OK]"
    }
    
    "dev" {
        Write-Color "[*] Running dev checks..." "Cyan"
        Write-Info "Lint..."
        Invoke-Command "npm run lint"
        
        Write-Info "Tests..."
        Invoke-Command "npm run test -- --passWithNoTests"
        
        Write-Success "Dev check complete"
    }
    
    "full-check" {
        Write-Color "[*] Running full check..." "Cyan"
        Write-Info "Quality checks..."
        Invoke-Command "npm run quality"
        
        Write-Info "Tests..."
        Invoke-Command "npm run test:all"
        
        Write-Info "Android build..."
        Invoke-Command "npm run android:build"
        
        Write-Success "Full check complete"
    }
    
    "clean" {
        Write-Color "[*] Cleaning artifacts..." "Cyan"
        if (Test-Path "build") { Remove-Item "build" -Recurse -Force }
        if (Test-Path "dist") { Remove-Item "dist" -Recurse -Force }
        if (Test-Path "coverage") { Remove-Item "coverage" -Recurse -Force }
        Write-Success "Cleaned"
    }
    
    "start" {
        Write-Color "[*] Starting Metro bundler..." "Cyan"
        Invoke-Command "npm start"
    }
    
    "info" {
        Write-Color "================================" "Blue"
        Write-Color "MyApp - Project Information" "Blue"
        Write-Color "================================" "Blue"
        Write-Host ""
        
        $nodeVersion = node --version
        $npmVersion = npm --version
        
        Write-Color "Node: $nodeVersion" "Cyan"
        Write-Color "npm: $npmVersion" "Cyan"
        Write-Host ""
        
        Write-Color "Available tools:" "Cyan"
        Write-Host "  [+] ESLint"
        Write-Host "  [+] Prettier"
        Write-Host "  [+] TypeScript"
        Write-Host "  [+] Jest"
        Write-Host "  [+] Playwright"
        Write-Host ""
    }
    
    "version" {
        Write-Color "Makefile.ps1 Version: 1.0" "Blue"
        $nodeVersion = node --version
        $npmVersion = npm --version
        Write-Host "Node: $nodeVersion"
        Write-Host "npm: $npmVersion"
        Write-Host ""
    }
    
    default {
        Write-Error "Unknown command: $Command"
        Write-Host "Run .\make help for available commands"
        exit 1
    }
}
