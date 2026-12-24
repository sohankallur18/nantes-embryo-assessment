<#
.SYNOPSIS
    Embryo Vision - Time-Lapse Embryo Assessment System - Local Development Startup Script
.DESCRIPTION
    Validates environment prerequisites (MongoDB Atlas, Python, PyTorch CUDA, Node.js),
    starts the FastAPI backend (port 5520) and Vite frontend (port 5220) in separate
    managed console windows, and opens the web application in the default browser.
#>

[CmdletBinding()]
param(
    [switch]$NoBrowser = $false,
    [switch]$SkipMongoCheck = $false
)

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "              EMBRYO VISION — TIME-LAPSE EMBRYO ASSESSMENT                      " -ForegroundColor White
Write-Host "           DINOv3 Gated Spatial-Temporal Deep Learning System                   " -ForegroundColor DarkCyan
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host ""

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -Path $ScriptDir

# Determine Python Executable (prioritize backend/.venv with PyTorch CUDA)
$venvPython = Join-Path $ScriptDir "backend\.venv\Scripts\python.exe"
if (Test-Path $venvPython) {
    $pythonExe = $venvPython
    Write-Host "[Python] Using dedicated GPU Virtual Environment: $venvPython" -ForegroundColor Green
} else {
    $pythonExe = "python"
    Write-Host "[Python] Virtual environment not found; using system Python." -ForegroundColor Yellow
}

# -----------------------------------------------------------------------------
# 1. MongoDB Connection Check
# -----------------------------------------------------------------------------
Write-Host "[1/5] Checking MongoDB Atlas cluster connectivity..." -NoNewline
if (-not $SkipMongoCheck) {
    try {
        $backendDirForCheck = Join-Path $ScriptDir "backend"
        $mongoTest = & $pythonExe -c "
import asyncio, sys
sys.path.insert(0, r'$backendDirForCheck')
from pymongo import AsyncMongoClient
from app.config import settings
async def check():
    client = AsyncMongoClient(settings.MONGO_URI, serverSelectionTimeoutMS=5000)
    await client.admin.command('ping')
    await client.close()
asyncio.run(check())
" 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host " [ONLINE - ATLAS CLOUD]" -ForegroundColor Green
        } else {
            Write-Host " [WARNING: NOT REACHABLE]" -ForegroundColor Yellow
            Write-Host "      Atlas connection output: $mongoTest" -ForegroundColor DarkYellow
            Write-Host "      Backend will start in degraded mode if cluster is temporarily unreachable." -ForegroundColor DarkYellow
        }
    } catch {
        Write-Host " [WARNING: UNREACHABLE]" -ForegroundColor Yellow
    }
} else {
    Write-Host " [SKIPPED]" -ForegroundColor Gray
}

# -----------------------------------------------------------------------------
# 2. Python & PyTorch CUDA Hardware Acceleration Validation
# -----------------------------------------------------------------------------
Write-Host "[2/5] Validating PyTorch & CUDA hardware acceleration..." -NoNewline
$pyCheck = & $pythonExe -c "
import torch, fastapi, timm
device_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU Fallback'
print(f'PyTorch {torch.__version__} | CUDA: {torch.cuda.is_available()} | Device: {device_name}')
" 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host " [WARNING: MISSING PACKAGES]" -ForegroundColor Yellow
    Write-Host "      Python error: $pyCheck" -ForegroundColor DarkYellow
} else {
    Write-Host " [OK] ($pyCheck)" -ForegroundColor Green
}

# -----------------------------------------------------------------------------
# 3. Node.js & Frontend Dependencies Check
# -----------------------------------------------------------------------------
Write-Host "[3/5] Validating Node.js & Vite environment..." -NoNewline
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Host " [FAILED]" -ForegroundColor Red
    Write-Error "Node.js was not found on system PATH. Please install Node.js 18+ and re-run."
    exit 1
}

if (-not (Test-Path "$ScriptDir\frontend\node_modules")) {
    Write-Host " [INSTALLING NODE MODULES]" -ForegroundColor Yellow
    Push-Location "$ScriptDir\frontend"
    npm install
    Pop-Location
} else {
    Write-Host " [OK]" -ForegroundColor Green
}

# -----------------------------------------------------------------------------
# 4. Launching Backend & Frontend Services
# -----------------------------------------------------------------------------
Write-Host "[4/5] Spawning application services..." -ForegroundColor White

$backendPath = Join-Path $ScriptDir "backend"
$frontendPath = Join-Path $ScriptDir "frontend"

# Launch Backend in new window
Write-Host "      Starting FastAPI Backend on http://127.0.0.1:5520..." -ForegroundColor Cyan
$backendCmd = "cd '$backendPath'; `$env:PYTHONPATH='.'; Write-Host '=========================================' -ForegroundColor Cyan; Write-Host '     EMBRYO VISION - FASTAPI BACKEND     ' -ForegroundColor White; Write-Host '     Port: 5520 | Docs: /docs            ' -ForegroundColor Cyan; Write-Host '=========================================' -ForegroundColor Cyan; & '$pythonExe' -m uvicorn app.main:app --host 127.0.0.1 --port 5520 --reload"
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $backendCmd

# Launch Frontend in new window
Write-Host "      Starting React Vite Frontend on http://localhost:5220..." -ForegroundColor Green
$frontendCmd = "cd '$frontendPath'; Write-Host '=========================================' -ForegroundColor Green; Write-Host '     EMBRYO VISION - REACT FRONTEND      ' -ForegroundColor White; Write-Host '     Port: 5220 | URL: http://localhost:5220' -ForegroundColor Green; Write-Host '=========================================' -ForegroundColor Green; npm run dev"
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", $frontendCmd

# -----------------------------------------------------------------------------
# 5. Service Liveness Check & Browser Launch
# -----------------------------------------------------------------------------
Write-Host "[5/5] Waiting for services to initialize..." -NoNewline
$backendOnline = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 1
    Write-Host "." -NoNewline
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:5520/api/health" -Method Get -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($response.status -eq "healthy" -or $response.status -eq "degraded") {
            $backendOnline = $true
            break
        }
    } catch {
        # continue waiting
    }
}

if ($backendOnline) {
    Write-Host " [ALL SERVICES READY]" -ForegroundColor Green
} else {
    Write-Host " [STARTUP IN PROGRESS]" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "   Embryo Vision is operational! Access the endpoints below:                    " -ForegroundColor White
Write-Host "                                                                                " -ForegroundColor White
Write-Host "   Frontend Application:    http://localhost:5220                               " -ForegroundColor Green
Write-Host "   Backend API & Swagger:   http://127.0.0.1:5520/docs                          " -ForegroundColor Cyan
Write-Host "   Backend Health Status:   http://127.0.0.1:5520/api/health                    " -ForegroundColor Gray
Write-Host "   Sample Upload Archive:   sample_test/SS527-8.zip                             " -ForegroundColor Yellow
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host ""

if (-not $NoBrowser) {
    Write-Host "Opening application in default web browser..." -ForegroundColor DarkGray
    Start-Process "http://localhost:5220"
}
