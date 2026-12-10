# Employee Management System

A full-stack web application designed to manage company departments, employees, projects, resource allocations, skills inventory, and leave requests.

---

## Table of Contents

1. [Architecture & Tech Stack](#architecture--tech-stack)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Backend Setup (Django & DRF)](#backend-setup-django--drf)
5. [Frontend Setup (React)](#frontend-setup-react)
6. [Running Automated Tests](#running-automated-tests)
7. [API Endpoints Reference](#api-endpoints-reference)
8. [Environment Variables](#environment-variables)

---

## Architecture & Tech Stack

- **Backend**: Python 3.13+, Django 6.1, Django REST Framework, SimpleJWT (JWT Authentication), `django-cors-headers`, `django-filter`.
- **Database**: PostgreSQL (Production/Development), SQLite in-memory (Automated Tests).
- **Frontend**: React 18, React Router, Axios, CSS Modules / Tailwind.

---

## Project Structure

```text
employeemanagementsystem/
├── backend/
│   ├── backend/                # Project configuration (settings, urls, wsgi)
│   ├── employees/              # Core application
│   │   ├── models/             # Modular database models
│   │   │   ├── department.py
│   │   │   ├── employee.py
│   │   │   ├── project.py
│   │   │   ├── allocation.py
│   │   │   ├── skill.py
│   │   │   └── leave.py
│   │   ├── department.py       # Serializers
│   │   ├── employee.py
│   │   ├── project.py
│   │   ├── allocation.py
│   │   ├── skill.py
│   │   ├── leave.py
│   │   ├── views.py            # ModelViewSets and dashboard endpoints
│   │   ├── urls.py             # App routing
│   │   ├── admin.py            # Django Admin registration
│   │   └── tests.py            # Unit and integration test suite
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   └── employee-management/    # React application
│       ├── src/
│       ├── public/
│       └── package.json
└── README.md
```

---

## Prerequisites

- **Python**: `3.10` or higher
- **Node.js**: `v18.x` or higher and `npm`
- **PostgreSQL**: Installed and running locally or accessible via network

---

## Backend Setup (Django & DRF)

### 1. Navigate to the backend directory
```bash
cd backend
```

### 2. Create and activate a virtual environment
```bash
# Using standard venv
python3 -m venv .venv
source .venv/bin/activate

# On Windows:
# .venv\Scripts\activate
```

### 3. Install backend dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure environment variables
Create a `.env` file inside `backend/` with the following variables:
```env
DB_NAME=employee_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

### 5. Run migrations
```bash
python manage.py makemigrations
python manage.py migrate
```

### 6. Create a superuser (for Django Admin access)
```bash
python manage.py createsuperuser
```

### 7. Run the development server
```bash
python manage.py runserver
```
The API will be available at `http://127.0.0.1:8000/`.

---

## Frontend Setup (React)

### 1. Navigate to the frontend directory
```bash
cd frontend/employee-management
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables (optional)
Create a `.env` file in `frontend/employee-management/` if custom API host is required:
```env
REACT_APP_API_BASE_URL=http://127.0.0.1:8000/api
```

### 4. Start the frontend development server
```bash
npm start
```
The application will run on `http://localhost:3000/`.

---

## Running Automated Tests

The test suite runs against an isolated in-memory SQLite database automatically without modifying your PostgreSQL database:

```bash
cd backend
python manage.py test employees
```

To run tests with verbose output:
```bash
python manage.py test employees -v 2
```

---

## API Endpoints Reference

All endpoints require JWT Bearer Token authentication (`Authorization: Bearer <access_token>`) except token generation.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/token/` | Obtain JWT token pair (login) |
| `POST` | `/api/token/refresh/` | Refresh expired access token |
| `GET`, `POST` | `/api/departments/` | List & create departments (includes `employee_count`) |
| `GET`, `POST` | `/api/employees/` | List & register employees (filterable by status/dept) |
| `GET`, `POST` | `/api/projects/` | List & register projects |
| `GET`, `POST` | `/api/allocations/` | Manage project assignments (validates $\le 100\%$ limit) |
| `GET`, `POST` | `/api/leaves/` | Submit leave requests |
| `POST` | `/api/leaves/{id}/approve/` | Approve pending leave |
| `POST` | `/api/leaves/{id}/reject/` | Reject pending leave |
| `GET` | `/api/dashboard/` | Aggregated dashboard KPI metrics |
