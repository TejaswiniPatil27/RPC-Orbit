# RPC Orbit — HRMS Suite

HRMS Suite for **R P Consultants & Services**, consisting of:

1. **`api/`** — NestJS + PostgreSQL (Prisma ORM) REST API with RBAC, Audit Logging, Geofenced & Live WFH Attendance, Mandatory Daily Work Status Gate, Leave & Holiday Rules, Task Management, AWS S3 Document Vault, Firebase Push Notifications (FCM), and Excel/PDF Reporting.
2. **`web/`** — React + TypeScript + Vite + Tailwind CSS Web Admin Panel featuring "Today's Office Dashboard", Employee Master & Exit Lifecycle, Role Email Reassignment, Attendance & Geofence Console, Leave/Holiday/Weekly-Off Console, Daily Work Status Viewer, Task Board, Document Vault, Reports Hub, and Audit Logs.
3. **`mobile/`** — React Native (`com.rpcorbit.app`) Employee & Manager Mobile App with Dual-Mode Punch-In (Geofenced Office/Client-Site & Live WFH), Mandatory Daily Work Status Punch-Out Gate, Leave Application + Medical Certificate Upload, Tasks, Documents, and FCM Push Approvals.

## Quick Start

### 1. Database (Docker)
```bash
docker compose up -d postgres
```

### 2. API (`api/`)
```bash
cd api
cp .env.example .env
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```
Swagger API Docs: `http://localhost:3000/api/docs`

### 3. Web Admin Panel (`web/`)
```bash
cd web
cp .env.example .env
npm install
npm run dev
```
Web App: `http://localhost:5173`

### 4. Mobile App (`mobile/` — `com.rpcorbit.app`)
```bash
cd mobile
cp .env.example .env
npm install
npx react-native run-android   # or run-ios
```
