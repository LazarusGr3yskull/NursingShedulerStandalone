# 🚀 Installation Guide

This guide will walk you through setting up the Pflege-Kopilot standalone application on your system.

## 📋 Prerequisites

### System Requirements
- **Operating System**: Windows 10+, macOS 10.14+, or Linux (Ubuntu 18.04+)
- **Node.js**: Version 18.0 or higher
- **Memory**: Minimum 4GB RAM (8GB recommended)
- **Storage**: 500MB free disk space

### Required Software
1. **Node.js and npm**
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation:
     ```bash
     node --version  # Should show v18.0.0 or higher
     npm --version   # Should show 8.0.0 or higher
     ```

## 🔧 Installation Steps

### Step 1: Download the Application

**Option A: Clone from GitHub (Recommended)**
```bash
git clone https://github.com/LazarusGr3yskull/NursingShedulerStandalone.git
cd NursingShedulerStandalone
```

**Option B: Download ZIP**
1. Go to the [GitHub repository](https://github.com/LazarusGr3yskull/NursingShedulerStandalone)
2. Click "Code" → "Download ZIP"
3. Extract the ZIP file to your desired location

### Step 2: Install Dependencies

Navigate to the application directory and install required packages:

```bash
# Navigate to the project directory
cd NursingShedulerStandalone

# Install all dependencies
npm install
```

This will install:
- Electron (desktop framework)
- React (UI framework)
- TypeScript (type safety)
- Vite (build tool)
- All other required dependencies

### Step 3: Verify Installation

Run the system diagnostics to ensure everything is properly installed:

```bash
npm run doctor
```

Expected output:
```
✅ Node.js version: v18.x.x
✅ npm version: 8.x.x
✅ Dependencies installed
✅ Build system ready
```

## 🎯 First Launch

### Development Mode (Recommended for first run)

```bash
npm run dev
```

This will:
1. Start the Vite development server on port 5173
2. Launch the Electron desktop application
3. Enable hot-reload for development

### Production Mode

```bash
# Build the application
npm run build

# Package for distribution
npm run pack
```

## 🗂️ Application Data

The application stores data locally in your system's user data directory:

- **Windows**: `%APPDATA%/pflege-kopilot-standalone/`
- **macOS**: `~/Library/Application Support/pflege-kopilot-standalone/`
- **Linux**: `~/.config/pflege-kopilot-standalone/`

### Database File
- **File**: `pk-db.json`
- **Purpose**: Stores all nursing staff, schedules, and configuration
- **Backup**: Automatically created in `/backups` folder

## 🔍 Troubleshooting

### Common Issues

**Issue**: `npm install` fails
```
Solution: Clear npm cache and try again
npm cache clean --force
npm install
```

**Issue**: Electron app doesn't start
```
Solution: Check Node.js version
node --version
# Should be 18.0.0 or higher
```

**Issue**: Build fails with TypeScript errors
```
Solution: Run the build with verbose output
npm run build:renderer -- --verbose
```

**Issue**: Port 5173 already in use
```
Solution: Kill the process using the port
# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5173 | xargs kill -9
```

### System Diagnostics

Run comprehensive diagnostics:

```bash
npm run doctor
```

This checks:
- Node.js and npm versions
- Dependency installation
- Build system configuration
- Port availability
- File permissions

## 🧪 Testing the Installation

### Run Test Suite

```bash
# Quick smoke test
npm run qa:smoke

# Full test suite
npm run qa:all
```

### Manual Verification

1. **Start the application**: `npm run dev`
2. **Check main window**: Should open with "Pflege-Kopilot – Standalone ✅"
3. **Navigate sections**: Test all menu items
4. **Add test data**: Create a sample nurse entry
5. **Generate schedule**: Run a test schedule generation

## 📱 Application Structure

After successful installation, you'll have:

```
NursingShedulerStandalone/
├── electron/          # Desktop application core
├── src/              # Frontend source code
├── dist-renderer/    # Built frontend (after build)
├── scripts/          # Utility scripts
├── docs/            # Documentation
├── fixtures/        # Sample data
└── backups/         # Automatic backups
```

## 🔄 Updates

### Updating the Application

```bash
# Pull latest changes
git pull origin main

# Update dependencies
npm install

# Rebuild if necessary
npm run build
```

### Backup Before Updates

```bash
# Create manual backup
npm run guard:snapshot
```

## 📞 Getting Help

If you encounter issues during installation:

1. **Check the logs**: Look for error messages in the terminal
2. **Run diagnostics**: `npm run doctor`
3. **Check GitHub Issues**: Search for similar problems
4. **Create new issue**: Provide system details and error logs

## ✅ Next Steps

After successful installation:

1. Read the [Configuration Guide](CONFIGURATION.md)
2. Follow the [Usage Guide](USAGE_GUIDE.md)
3. Explore the sample data in `/fixtures`
4. Set up your first nursing team

---

**Installation complete!** 🎉 Your Pflege-Kopilot is ready to streamline nursing scheduling.
