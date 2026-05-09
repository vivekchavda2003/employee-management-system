# 🏢 Employee Management System (EMS)

A RESTful API built with **NestJS**, **MongoDB**, and **Redis** for managing admins, employees, and attendance tracking with role-based access control and downloadable reports.

---

## ✨ Features

- 🔐 JWT Authentication for Admins and Employees
- 👑 Role-Based Access Control (SUPER_ADMIN, ADMIN, EMPLOYEE)
- 👤 Admin & Employee CRUD with soft delete
- 🕐 Attendance punch-in / punch-out tracking
- 📊 Download attendance reports (CSV / PDF)
- ⚡ Redis caching with MongoDB fallback
- 📚 Swagger API docs at `/api/docs`

---

## 🛠 Tech Stack

| | |
|---|---|
| Framework | NestJS + TypeScript |
| Database | MongoDB (Mongoose) |
| Cache | Redis (ioredis) |
| Auth | JWT + Passport.js |
| Docs | Swagger |
| Container | Docker + Docker Compose |

---

## ⚙️ Installation & Setup

### Option 1 — Docker (Recommended)

Runs the app, MongoDB, and Redis together with a single command.

**1. Clone the repository**
```bash
git clone https://github.com/vivekchavda2003/employee-management-system.git
cd employee-management-system
```

**2. Create a `.env` file in the project root**
```env
MONGO_URI=mongodb://mongo:27017/ems
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=1d
PORT=3000
```

**3. Start all services**
```bash
docker-compose up --build
```

App runs at: `http://localhost:3000`
Swagger docs: `http://localhost:3000/api`

---

### Option 2 — Run Locally

**1. Clone the repository**
```bash
git clone https://github.com/vivekchavda2003/employee-management-system.git
cd employee-management-system
```

**2. Install dependencies**
```bash
npm install
```

**3. Start MongoDB and Redis via Docker**
```bash
docker-compose up -d mongo redis
```

**4. Create a `.env` file**
```env
MONGO_URI=mongodb://localhost:27017/ems
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=1d
PORT=3000
```

**5. Run the app**
```bash
# Development (with hot reload)
npm run start:dev

# Production
npm run build && npm run start:prod
```

---

## 🌱 Seed the Database

After the app is running, create the first **SUPER_ADMIN** account:

```bash
# If running locally
npm run seed

# If running inside Docker
docker exec -it ems_app npm run seed
```

This creates:

| Field | Value |
|---|---|
| Email | `superadmin@ems.com` |
| Password | `Admin@123` |
| Role | `SUPER_ADMIN` |

---

## 🔑 Login & Authorize via Swagger

**1.** Open `http://localhost:3000/api`

**2.** Call `POST /auth/login` with:
```json
{
  "email": "superadmin@ems.com",
  "password": "Admin@123",
  "type": "admin"
}
```

**3.** Copy the `access_token` from the response

**4.** Click **Authorize 🔓** at the top of Swagger → paste the token → click **Authorize**

All protected endpoints will now work.

---

## 📌 Key Endpoints

| Method | Endpoint | Role |
|---|---|---|
| POST | `/auth/login` | Public |
| POST | `/admins` | SUPER_ADMIN |
| GET | `/admins` | SUPER_ADMIN |
| POST | `/employees` | SUPER_ADMIN, ADMIN |
| GET | `/employees` | SUPER_ADMIN, ADMIN |
| POST | `/attendance/punch-in` | EMPLOYEE |
| PATCH | `/attendance/punch-out` | EMPLOYEE |
| GET | `/attendance/report/download` | SUPER_ADMIN, ADMIN |

Full documentation available at `http://localhost:3000/api`.

---

## 🐳 Useful Docker Commands

```bash
# Start everything
docker-compose up --build

# Run in background
docker-compose up --build -d

# Stop everything
docker-compose down

# View app logs
docker-compose logs -f app

# Fresh start (deletes all data)
docker-compose down -v
```