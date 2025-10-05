#!/usr/bin/env node

/**
 * Debug Script - Prüft CSS-Loading und erstellt Test-HTML
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Debug: CSS-Loading und animierter Hintergrund...');

// Prüfe ob CSS-Datei existiert
const cssPath = path.join(__dirname, '..', 'src', 'animated-background.css');
if (fs.existsSync(cssPath)) {
  console.log('✅ CSS-Datei existiert:', cssPath);
  const cssContent = fs.readFileSync(cssPath, 'utf8');
  console.log('📄 CSS-Inhalt (erste 200 Zeichen):', cssContent.substring(0, 200));
} else {
  console.log('❌ CSS-Datei nicht gefunden:', cssPath);
}

// Prüfe ob Komponente existiert
const componentPath = path.join(__dirname, '..', 'src', 'components', 'AnimatedBackground.tsx');
if (fs.existsSync(componentPath)) {
  console.log('✅ Komponente existiert:', componentPath);
} else {
  console.log('❌ Komponente nicht gefunden:', componentPath);
}

// Erstelle Test-HTML
const testHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>Test Animated Background</title>
    <style>
        body { margin: 0; padding: 0; }
        .test-container {
            position: relative;
            width: 100vw;
            height: 100vh;
            background: #000;
        }
        .test-content {
            position: relative;
            z-index: 10;
            color: white;
            padding: 20px;
            font-family: Arial, sans-serif;
        }
    </style>
    <link rel="stylesheet" href="../src/animated-background.css">
</head>
<body>
    <div class="test-container">
        <div class="animated-background"></div>
        <div class="test-content">
            <h1>🎨 Test: Animierter Hintergrund</h1>
            <p>Falls du einen bunten, animierten Hintergrund siehst, funktioniert es!</p>
            <p>Falls nicht, gibt es ein Problem mit dem CSS-Loading.</p>
        </div>
    </div>
</body>
</html>
`;

const testHtmlPath = path.join(__dirname, '..', 'test-animated-background.html');
fs.writeFileSync(testHtmlPath, testHtml);
console.log('📄 Test-HTML erstellt:', testHtmlPath);
console.log('🌐 Öffne test-animated-background.html im Browser zum Testen');

console.log('\n🔧 Nächste Schritte:');
console.log('1. Öffne test-animated-background.html im Browser');
console.log('2. Falls sichtbar: Problem liegt in der App-Integration');
console.log('3. Falls nicht sichtbar: Problem liegt im CSS-Loading');






