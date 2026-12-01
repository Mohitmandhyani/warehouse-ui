# 🏭 Warehouse Management System

<p align="center">
  <strong>A modern, real-time dashboard for managing an automated shuttle warehouse.</strong>
</p>

<p align="center">
  Built with React ⚛️ · TypeScript 🔷 · Vite ⚡ · Django REST Framework 🐍
</p>

---

## 🚀 Overview

The **Warehouse Management System (WMS)** is a full-stack application designed to simulate and manage a 5×5 automated warehouse storage grid.

The system provides an interactive warehouse map, inventory visibility, pallet loading and unloading workflows, shuttle monitoring, operational history, analytics for auditors, and role-based access control.

Designed with a modern dashboard experience, the application brings warehouse operations into one centralized interface.

## ✨ Features

### 📊 Command Center
- Real-time warehouse capacity overview.
- Occupied and available storage location metrics.
- Warehouse utilization visualization.
- Shuttle status and battery monitoring.
- Recent operational activity overview.

### 🗺️ Interactive Warehouse Map
- Visual 5×5 warehouse grid.
- Dedicated A1 transfer point.
- Clear visual distinction between occupied and available locations.
- Click occupied locations to inspect pallet information.
- Automatic warehouse data refresh.

### 📦 Inventory Management
- Centralized inventory view.
- Searchable pallet inventory.
- Pallet number and barcode visibility.
- Product name and quantity details.
- Destination information.
- Storage location tracking.

### 🔄 Warehouse Operations
- Pallet loading workflows.
- Pallet unloading workflows.
- Storage location assignment.
- Operation history tracking.
- Role-aware operation controls.

### 🚚 Shuttle Monitoring
- Shuttle identification.
- Shuttle operational status.
- Battery level monitoring.
- Database-backed shuttle information.

### 📈 Auditor Dashboard
- Warehouse occupancy metrics.
- Historical occupancy visualization.
- Warehouse performance overview.
- Read-only access for auditors.

### 📝 Activity History
- Warehouse operation records.
- Loading and unloading activity.
- Pallet and location details.
- Search and filtering of operational records.

### 👥 User Management
- Admin-controlled user creation.
- Role assignment.
- Account activation and deactivation.
- User management interface.

### 🔐 Role-Based Access Control

| 👤 Role | 🔑 Access |
|---|---|
| 🛡️ Admin | Full system access, warehouse operations and user management |
| 🔧 Technician | Loading and unloading warehouse operations |
| 📋 Auditor | Read-only warehouse information and analytics |

Authorization is enforced by the backend API, not just the frontend interface.

---

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| ⚛️ React | Frontend UI |
| 🔷 TypeScript | Type-safe application development |
| ⚡ Vite | Development server and build tooling |
| 🎨 CSS | Dashboard styling and responsive UI |
| 🦾 Lucide React | Interface icons |
| 📊 Recharts | Analytics and chart visualizations |
| 🐍 Django | Backend framework |
| 🔌 Django REST Framework | REST API |
| 🗄️ SQLite | Local persistent database |

---

## 🏗️ Architecture

```text
┌──────────────────────────────────────────┐
│              React Frontend             │
│         React + TypeScript + Vite       │
│                                          │
│  Overview · Map · Inventory · History    │
│       Auditor · User Management          │
└────────────────────┬─────────────────────┘
                     │
                     │ REST API
                     │
┌────────────────────▼─────────────────────┐
│             Django REST API              │
│                                          │
│  Authentication · Permissions · Models   │
│  Warehouse Operations · Analytics         │
└────────────────────┬─────────────────────┘
                     │
┌────────────────────▼─────────────────────┐
│                SQLite                   │
│                                          │
│  Users · Pallets · Slots · History       │
│              · Shuttle                   │
└──────────────────────────────────────────┘
```

---

## 📂 Project Repositories

| Component | Repository |
|---|---|
| 🖥️ Frontend | [warehouse-ui](https://github.com/Mohitmandhyani/warehouse-ui) |
| ⚙️ Backend | [warehouse-api](https://github.com/Mohitmandhyani/warehouse-api) |

---

## ⚙️ Getting Started

Follow these steps to run the frontend locally.

### 📋 Prerequisites

Ensure you have installed:

- [Node.js](https://nodejs.org/) — LTS version recommended.
- npm — included with Node.js.
- Git.

Verify your installations:

```bash
node --version
npm --version
git --version
```

### 1️⃣ Clone the repository

```bash
git clone https://github.com/Mohitmandhyani/warehouse-ui.git
```

Navigate into the project:

```bash
cd warehouse-ui
```

### 2️⃣ Install dependencies

```bash
npm install
```

This installs the dependencies defined in `package.json`.

### 3️⃣ Configure the API

The frontend communicates with the Django backend.

Ensure the backend API is running and configure the frontend API URL if required by the environment configuration.

The backend repository and setup instructions are available here:

➡️ [Warehouse API Repository](https://github.com/Mohitmandhyani/warehouse-api)

### 4️⃣ Start the development server

```bash
npm run dev
```

Vite will display the local development URL in your terminal, typically:

```text
http://localhost:5173
```

Open this URL in your browser.

### 🎉 You're ready!

---

## 🏗️ Production Build

Build the application for production:

```bash
npm run build
```

The optimized output will be generated in the `dist/` directory.

### 🔍 Preview the production build

```bash
npm run preview
```

---

## 📡 Backend Integration

The frontend integrates with a Django REST API for:

- 🔐 Authentication.
- 🗺️ Warehouse map data.
- 📦 Inventory and pallet information.
- 🔄 Loading and unloading operations.
- 🚚 Shuttle status.
- 📝 Operational history.
- 📈 Occupancy analytics.
- 👥 User management.

The backend is maintained separately:

➡️ **[warehouse-api](https://github.com/Mohitmandhyani/warehouse-api)**

---

## 🎯 Application Navigation

| Section | Description |
|---|---|
| 📊 Overview | Warehouse KPIs, capacity, utilization and recent activity |
| 🗺️ Warehouse | Interactive storage grid |
| 📦 Inventory | Search and inspect pallet records |
| 📝 Activity | Operational history |
| 📈 Auditor | Historical metrics and analytics |
| ⚙️ Settings | Administrative user management |

---

## 🔒 Security & Permissions

- 🔐 Authenticated API access.
- 👥 Role-based authorization.
- 🛡️ Backend-enforced permissions.
- 🚫 Restricted warehouse operations for unauthorized users.
- 📋 Read-only auditor access.
- 👤 Administrative account management safeguards.

---

## 💡 Design Philosophy

- 🌙 Modern dark dashboard aesthetic.
- 🧭 Intuitive navigation.
- 📱 Responsive interface.
- 📊 Data-first visualization.
- ⚡ Efficient operational workflows.
- ♿ Clear visual feedback.
- 🧩 Modular full-stack architecture.

---

## 👨‍💻 Author

Developed as a full-stack warehouse management system project.

---

## 📜 License

This project was created for educational and evaluation purposes.

## 📚 Additional Documentation

- [System Design](DESIGN.md) — Architecture, design decisions, data flow and technical details.
- [AI Usage Disclosure](AI_USAGE.md) — AI assistance used during project development.

## ⚙️ Backend Setup

The frontend requires the Django REST API backend to be running.

Backend repository: [warehouse-api](https://github.com/Mohitmandhyani/warehouse-api)

To set up the backend locally:

1. Clone the backend repository.
2. Follow the backend README instructions to configure the environment.
3. Install the backend dependencies.
4. Apply database migrations and seed the database.
5. Start the Django development server.

Configure the frontend API base URL using `VITE_API_BASE_URL` if needed. See the backend repository README for detailed backend setup instructions.
