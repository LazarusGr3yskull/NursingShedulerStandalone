# 🏥 Pflege-Kopilot – Nursing Scheduler

A standalone desktop application for intelligent nursing staff scheduling and roster management, built with Electron, React, and TypeScript.

## 🚀 Key Features

- **Smart Scheduling Engine**: Automated nurse assignment based on skills, availability, and healthcare regulations
- **Rule-Based Validation**: Enforces German healthcare standards (rest hours, consecutive days, skill matching)
- **Demand Planning**: Flexible shift demand management with template support
- **Real-Time Reports**: Comprehensive scheduling reports and analytics
- **Offline Capability**: Fully functional standalone application with local data storage
- **Modern UI**: Clean, responsive interface built with React and modern CSS

## 📋 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/LazarusGr3yskull/NursingShedulerStandalone.git
   cd NursingShedulerStandalone
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development mode**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   npm run pack
   ```

### First Run
- The application will create a local database file in your user data directory
- Start by adding nursing staff in the "Nurses" section
- Configure shift demand in the "Demand" section
- Generate your first roster in the "Generate" section

## 📖 Documentation

- **[Installation Guide](docs/INSTALLATION.md)** - Detailed setup instructions
- **[Configuration Guide](docs/CONFIGURATION.md)** - Customizing rules and parameters
- **[Usage Guide](docs/USAGE_GUIDE.md)** - Complete workflow examples

## 🧪 Testing

Run the comprehensive test suite:

```bash
# Unit tests
npm run qa:unit

# Smoke tests (business logic)
npm run qa:smoke

# Full test suite
npm run qa:all
```

## 🏗️ Project Structure

```
├── electron/           # Electron main process
├── src/               # React frontend source
│   ├── app/          # Main application components
│   ├── components/   # Reusable UI components
│   ├── engine/       # Scheduling engine core
│   ├── pages/        # Application pages
│   └── store/        # Data management
├── scripts/          # Build and test scripts
├── docs/            # Documentation
└── fixtures/        # Sample data
```

## ⚙️ Configuration

The application supports extensive customization:
- Shift times and durations
- Rest hour requirements
- Maximum consecutive working days
- Skill requirements and matching
- Unit-specific rules

See [Configuration Guide](docs/CONFIGURATION.md) for details.

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run pack` - Package application
- `npm run qa:all` - Run all tests
- `npm run doctor` - System diagnostics

### Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **Desktop**: Electron 28
- **Styling**: Modern CSS with animations
- **Data**: Local JSON storage with IPC
- **Testing**: Custom test framework

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

### Areas for Contribution
- Additional scheduling algorithms
- New validation rules
- UI/UX improvements
- Documentation enhancements
- Test coverage improvements

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/LazarusGr3yskull/NursingShedulerStandalone/issues)
- **Documentation**: Check the `/docs` folder
- **Community**: Open discussions in GitHub Discussions

## 🙏 Acknowledgments

- German healthcare scheduling regulations
- React and Electron communities
- Open source contributors

---

**Pflege-Kopilot** - Making nursing scheduling intelligent and efficient. 🏥✨