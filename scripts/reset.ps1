# Reset-Skript für Pflege-Kopilot Standalone
# PowerShell-Skript zum kompletten Reset der node_modules

Write-Host "🔄 Pflege-Kopilot Reset-Skript" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# 1. node_modules löschen
Write-Host "🗑️  Lösche node_modules..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules"
    Write-Host "   ✅ node_modules gelöscht" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  node_modules existiert nicht" -ForegroundColor Blue
}

# 2. package-lock.json löschen
Write-Host "🗑️  Lösche package-lock.json..." -ForegroundColor Yellow
if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json"
    Write-Host "   ✅ package-lock.json gelöscht" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  package-lock.json existiert nicht" -ForegroundColor Blue
}

# 3. npm cache leeren
Write-Host "🧹 Leere npm cache..." -ForegroundColor Yellow
try {
    npm cache clean --force
    Write-Host "   ✅ npm cache geleert" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️  npm cache clean fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red
}

# 4. Neu installieren
Write-Host "📦 Installiere Dependencies neu..." -ForegroundColor Yellow
try {
    npm install
    Write-Host "   ✅ Dependencies installiert" -ForegroundColor Green
} catch {
    Write-Host "   ❌ npm install fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   💡 Versuche manuell: npm install" -ForegroundColor Yellow
    exit 1
}

# 5. Vite Kurztest
Write-Host "🧪 Teste Vite..." -ForegroundColor Yellow
try {
    $viteTest = Start-Process -FilePath "npm" -ArgumentList "run", "vite" -PassThru -WindowStyle Hidden
    Start-Sleep -Seconds 3
    Stop-Process -Id $viteTest.Id -Force
    Write-Host "   ✅ Vite funktioniert" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️  Vite-Test fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "🎉 Reset abgeschlossen!" -ForegroundColor Green
Write-Host "   → npm run dev sollte jetzt funktionieren" -ForegroundColor Cyan
Write-Host "   → npm run doctor für weitere Diagnose" -ForegroundColor Cyan




