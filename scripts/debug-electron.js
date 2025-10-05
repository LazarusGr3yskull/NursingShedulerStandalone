#!/usr/bin/env node

/**
 * Debug Electron Start
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🔍 DEBUG ELECTRON START...\n');

// Starte Vite
console.log('1️⃣ Starte Vite...');
const vite = spawn('npx', ['vite', '--host'], {
  stdio: 'pipe',
  shell: true
});

vite.stdout.on('data', (data) => {
  console.log(`[VITE] ${data.toString().trim()}`);
});

vite.stderr.on('data', (data) => {
  console.log(`[VITE ERROR] ${data.toString().trim()}`);
});

// Warte 3 Sekunden, dann starte Electron
setTimeout(() => {
  console.log('\n2️⃣ Starte Electron...');
  
  const electron = spawn('npx', ['electron', '.'], {
    stdio: 'pipe',
    shell: true,
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: 'http://localhost:5173'
    }
  });

  electron.stdout.on('data', (data) => {
    console.log(`[ELECTRON] ${data.toString().trim()}`);
  });

  electron.stderr.on('data', (data) => {
    console.log(`[ELECTRON ERROR] ${data.toString().trim()}`);
  });

  electron.on('close', (code) => {
    console.log(`\n[ELECTRON] Process exited with code ${code}`);
    if (code !== 0) {
      console.log('❌ Electron beendet sich mit Fehler!');
    } else {
      console.log('✅ Electron beendet sich normal');
    }
  });

  // Beende nach 10 Sekunden
  setTimeout(() => {
    console.log('\n3️⃣ Beende Prozesse...');
    electron.kill();
    vite.kill();
    process.exit(0);
  }, 10000);

}, 3000);






