# FinTracker - One-click Windows setup
# Run in VS Code terminal: .\setup.ps1

Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force

Write-Host "`n=== FinTracker Setup ===" -ForegroundColor Cyan

# Check for Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "`n[1/3] Node.js not found. Installing via winget..." -ForegroundColor Yellow
    winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
    # Reload PATH
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host "Node.js installed. Please CLOSE and REOPEN this terminal, then run .\setup.ps1 again." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "`n[1/3] Node.js $(node --version) found." -ForegroundColor Green
}

# Install dependencies
Write-Host "`n[2/3] Installing dependencies..." -ForegroundColor Yellow
npm install --legacy-peer-deps
if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed." -ForegroundColor Red; exit 1 }
Write-Host "Dependencies installed." -ForegroundColor Green

# Done
Write-Host "`n[3/3] Setup complete!" -ForegroundColor Green
Write-Host "`n=== Next Steps ===" -ForegroundColor Cyan
Write-Host "1. Install 'Expo Go' from the App Store on your iPhone"
Write-Host "2. Run:  npx expo start"
Write-Host "3. Scan the QR code with your iPhone camera"
Write-Host "   (Make sure your phone and PC are on the same Wi-Fi)`n"
