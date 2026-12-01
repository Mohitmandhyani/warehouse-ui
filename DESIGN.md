# 🏗️ Warehouse Management System — Design Document

## 1. 📌 Introduction

The Warehouse Management System (WMS) is a full-stack web application designed to simulate the operation of a 5×5 automated warehouse storage grid.

The application provides a centralized interface for warehouse operations, including storage visualization, pallet management, loading and unloading, shuttle monitoring, operational history, analytics, and user administration.

The system is designed around three user roles:

- **Admin:** Full operational and administrative access.
- **Technician:** Warehouse loading and unloading operations.
- **Auditor:** Read-only access to warehouse information and analytics.

---

## 2. 🎯 Design Goals

The system was designed with the following goals:

- **Visibility:** Provide a clear representation of warehouse occupancy.
- **Usability:** Keep common warehouse operations straightforward.
- **Security:** Enforce permissions at the backend.
- **Consistency:** Keep warehouse map, inventory, and activity data synchronized.
- **Traceability:** Record warehouse movements and operational history.
- **Maintainability:** Separate frontend presentation from backend business logic.
- **Responsiveness:** Provide a modern interface suitable for different screen sizes.

---

## 3. 🏛️ System Architecture

The application follows a frontend-backend architecture.

### Frontend

The frontend is built using React and TypeScript with Vite. It provides the dashboard, warehouse map, inventory view, operational workflows, auditor dashboard, activity history, and settings interface.

### Backend

The backend uses Django and Django REST Framework. It handles authentication, authorization, data validation, warehouse operations, persistence, shuttle data, and historical records.

### Database

SQLite is used for persistent storage in the local development and evaluation setup.

### Architecture Overview

```text
┌─────────────────────────────────────────────┐
│              Frontend Layer                │
│                                             │
│       React · TypeScript · Vite             │
│                                             │
│  Dashboard · Map · Inventory · Activity     │
│  Auditor · Settings · Operations             │
└──────────────────────┬──────────────────────┘
                       │
                       │ HTTP REST API
                       │ Authentication
                       │
┌──────────────────────▼──────────────────────┐
│               Backend Layer                 │
│                                             │
│          Django · REST Framework             │
│                                             │
│  Authentication · Authorization              │
│  Validation · Business Logic                 │
│  Warehouse Operations · Analytics             │
└──────────────────────┬──────────────────────┘
                       │
                       │ ORM
                       │
┌──────────────────────▼──────────────────────┐
│              Persistence Layer              │
│                                             │
│                  SQLite                     │
│                                             │
│ Users · Storage Slots · Pallets             │
│ History · Shuttle · Snapshots                │
└─────────────────────────────────────────────┘
```

---

## 4. 🗺️ Warehouse Layout

The warehouse is represented as a 5×5 grid containing 25 positions.

- **A1:** Dedicated transfer point.
- **Remaining positions:** 24 storage locations.

Storage locations are visually represented according to occupancy.

| State | Visual Representation | Meaning |
|---|---|---|
| Available | 🟢 Green | Location is free |
| Occupied | 🔴 Red | Location contains a pallet |
| Transfer point | 📍 A1 | Transfer point used for warehouse operations |

The map provides a visual representation of warehouse availability and allows inspection of occupied locations.

---

## 5. 📦 Data Model

The backend uses Django models to represent warehouse entities.

### StorageSlot

Represents a storage location in the warehouse.

Responsibilities:

- Represent storage positions.
- Track occupancy.
- Associate storage positions with pallets.

### Pallet

Represents a pallet stored within the warehouse.

Responsibilities:

- Store pallet identification information.
- Track barcode and product information.
- Store quantity and destination.
- Associate pallets with storage locations.

### OperationHistory

Records warehouse operations.

Responsibilities:

- Record loading and unloading actions.
- Maintain operational timestamps.
- Track the affected pallet and location.
- Record the user responsible for an operation.

### Shuttle

Represents the warehouse shuttle system.

Responsibilities:

- Store shuttle identification.
- Track operational status.
- Maintain battery information.

### DailyWarehouseSnapshot

Stores warehouse occupancy information over time.

Responsibilities:

- Preserve historical warehouse metrics.
- Support occupancy analysis.
- Provide historical information for the auditor dashboard.

### UserProfile

Stores additional user information associated with application users.

Responsibilities:

- Associate users with application roles.
- Support role-based permissions.

---

## 6. 🔐 Authentication and Authorization

The system uses authenticated API requests and role-based permissions.

The frontend adjusts the interface according to the authenticated user's role. The backend independently enforces permissions to prevent unauthorized operations.

### Admin

Admin users can:

- View warehouse information.
- Perform loading and unloading operations.
- Access inventory and activity history.
- View analytics.
- Create and manage users.
- Change user roles and account status.

### Technician

Technicians can:

- View warehouse information.
- Inspect occupied storage locations.
- Perform loading operations.
- Perform unloading operations.
- View operational information available to authenticated users.

Technicians cannot manage application users.

### Auditor

Auditors have read-only access.

They can:

- View warehouse occupancy.
- Inspect warehouse information.
- Access analytics.
- Review historical occupancy information.

Auditors cannot perform warehouse loading or unloading operations or manage users.

### Permission Enforcement

Permission checks are implemented on the backend.

Frontend role-based rendering improves usability but is not treated as the security boundary.

---

## 7. 🔄 Warehouse Workflows

### Loading Workflow

1. An authorized user initiates a loading operation.
2. The frontend collects pallet and operation information.
3. The request is sent to the backend.
4. The backend validates the operation and permissions.
5. A suitable available storage location is assigned.
6. The pallet and storage location are updated.
7. The operation is recorded in history.
8. Updated warehouse data is reflected in the interface.

### Unloading Workflow

1. An authorized user selects an occupied storage location.
2. The unloading operation is initiated.
3. The backend validates the request.
4. The pallet is removed from the storage location.
5. The storage location becomes available.
6. The operation is recorded in history.
7. The warehouse map and inventory are refreshed.

### Warehouse Inspection Workflow

1. The user opens the warehouse map.
2. The application retrieves warehouse data from the API.
3. Storage locations are displayed according to occupancy.
4. The user can inspect occupied locations.
5. The application periodically refreshes warehouse data.

---

## 8. 📡 API and Frontend Communication

The frontend communicates with the Django REST API using HTTP requests.

The API is responsible for:

- Authentication.
- Warehouse map data.
- Pallet loading and unloading.
- Shuttle information.
- Operational history.
- Occupancy history.
- User management.

Authenticated requests include the authentication token.

The frontend periodically refreshes relevant warehouse data to keep the displayed state up to date.

---

## 9. 📊 Analytics and Historical Data

The Auditor Dashboard provides warehouse analytics.

The system maintains historical occupancy snapshots to support time-based analysis.

Historical information can be used to observe:

- Warehouse utilization.
- Occupancy changes.
- Capacity trends.
- Historical storage availability.

Operational history provides traceability for warehouse movements.

---

## 10. 🎨 User Interface Design

The interface follows a modern dashboard design approach.

### Design Principles

- Dark visual theme.
- Clear visual hierarchy.
- Consistent navigation.
- Data-focused dashboard cards.
- Interactive warehouse grid.
- Responsive layouts.
- Visual distinction between occupied and available locations.
- Contextual operational controls.

### Navigation

The application is organized into the following primary sections:

- Overview
- Warehouse
- Inventory
- Activity
- Auditor
- Settings

Access to administrative functionality is restricted according to the authenticated user's role.

---

## 11. 🛡️ Data Integrity and Safety

The system includes backend validation and role-based permission checks.

Important safeguards include:

- Unauthorized warehouse operations are rejected.
- User-management actions are restricted to Admin users.
- Administrative safeguards prevent certain unsafe account changes.
- Warehouse operations update persistent data.
- Operational history provides movement traceability.
- The frontend does not serve as the sole authorization mechanism.

---

## 12. ⚖️ Design Trade-offs

### SQLite

SQLite was selected for a simple, lightweight, persistent development and evaluation environment.

It reduces setup complexity while allowing the application to persist warehouse information.

### Frontend and Backend Separation

Separate repositories allow the frontend and backend to be developed, tested, configured, and deployed independently.

### Polling-Based Refresh

Periodic API polling keeps the warehouse dashboard updated without introducing the additional infrastructure required for WebSocket-based communication.

### Role-Based UI

The frontend hides or restricts controls that are not relevant to a user role, while backend permissions independently enforce authorization.

---

## 13. 🚀 Future Improvements

Potential future improvements include:

- WebSocket-based live warehouse updates.
- More advanced warehouse allocation strategies.
- Additional operational analytics.
- Exportable activity reports.
- Enhanced barcode scanning integration.
- More extensive automated integration and end-to-end testing.
- Deployment with scalable database infrastructure.

---

## 14. 📌 Conclusion

The Warehouse Management System provides a structured, role-aware interface for managing warehouse inventory and operations.

The architecture separates user interface responsibilities, backend business logic, authorization, and persistence. This separation supports maintainability, traceability, and further development of the warehouse simulation.