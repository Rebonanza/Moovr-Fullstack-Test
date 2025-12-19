# Product Requirement Document (PRD)

## 1. Overview
Modul **Master Product & Custom Attribute** adalah layanan backend berbasis REST API yang bertanggung jawab untuk mengelola data product beserta atribut dinamis (custom attribute), audit trail, import/export data, serta integrasi eksternal melalui webhook.

Sistem ini dirancang dengan arsitektur **service-oriented**, scalable, dan siap diintegrasikan dengan sistem lain melalui mekanisme event (webhook).

---

## 2. Goals & Objectives

### Goals
- Menyediakan sistem manajemen product yang fleksibel
- Mendukung custom attribute tanpa perubahan skema product
- Menyediakan audit trail untuk setiap perubahan data
- Mendukung integrasi eksternal melalui webhook
- Menyediakan proses import/export asynchronous

### Non-Goals
- Tidak membangun consumer webhook
- Tidak membangun UI e-commerce
- Tidak mencakup manajemen inventory atau order

---

## 3. Tech Stack

### Backend
- Framework: **Laravel 12 (RESTful API)**
- Architecture Pattern:
  - Resource Layer
  - Service Layer
- Authentication:
  - JWT Access Token
  - JWT Refresh Token
- Queue & Cache:
  - Redis
- Database:
  - Relational Database (MySQL/PostgreSQL)

### Frontend
- Framework: **React + TypeScript**
- State Management:
  - Zustand (global state)
  - TanStack React Query (server state)
- HTTP Client: Axios (dengan interceptor)
- UI Library: shadcn/ui
- Tooling:
  - ESLint
  - Prettier

---

## 4. User Roles

| Role | Description |
|-----|------------|
| Admin | Mengelola product dan custom attribute |

---

## 5. Functional Requirements

### 5.1 Authentication

- Sistem menggunakan JWT authentication
- Access token untuk request API
- Refresh token untuk mendapatkan access token baru
- Token disimpan di memory / secure storage frontend

---

### 5.2 Product Management

#### Product Fields (Base)
- id
- name
- sku
- description
- status
- created_at
- updated_at
- deleted_at (soft delete)

#### Features
- Create product
- Read product detail
- Update product
- Soft delete product
- Duplicate product (beserta custom attribute)

---

### 5.3 Custom Attribute

#### Requirements
- Product dapat memiliki atribut dinamis
- Custom attribute tidak hardcoded di tabel product
- Mendukung berbagai tipe data:
  - string
  - number
  - boolean
  - date

#### Behavior
- Custom attribute ikut diproses pada:
  - create
  - update
  - duplicate
  - import
  - export

---

### 5.4 Product Listing

#### Capabilities
- Search (keyword-based)
- Sorting (ASC/DESC)
- Filtering (field & custom attribute)
- Pagination

#### Backend
- Server-side processing

---

### 5.5 Import & Export

#### Import
- Format: CSV / Excel
- Proses asynchronous menggunakan queue (Redis)
- Validasi data sebelum insert
- Custom attribute dipetakan berdasarkan key

#### Export
- Format: CSV / Excel
- Mendukung custom attribute
- Proses asynchronous

---

### 5.6 Webhook

#### Purpose
Webhook digunakan untuk memberikan notifikasi ke sistem eksternal ketika terjadi perubahan data product.

#### Events
- product.created
- product.updated

#### Behavior
- Sistem bertindak sebagai **producer**
- Mengirim HTTP POST ke URL webhook terdaftar
- Proses webhook dijalankan melalui queue (Redis)

#### Payload Example
```json
{
  "event": "product.updated",
  "product_id": 123,
  "timestamp": "2025-12-17T21:30:00Z",
  "data": {
    "name": "Product A",
    "custom_attributes": {
      "color": "black",
      "weight": "1kg"
    }
  }
}
```

---

### 5.7 Audit Trail

#### Tracked Actions
- Create
- Update
- Delete
- Duplicate
- Import

#### Audit Fields
- id
- action
- product_id
- before_data (JSON)
- after_data (JSON)
- created_at

---

## 6. Non-Functional Requirements

- REST API compliant
- Clean separation of concern (Controller → Service → Repository)
- Queue-based background processing
- Code formatting enforced via Prettier
- Consistent linting via ESLint
- Secure authentication handling

---

## 7. API Design (High Level)

### Product
- POST /api/products
- GET /api/products
- GET /api/products/{id}
- PUT /api/products/{id}
- DELETE /api/products/{id}
- POST /api/products/{id}/duplicate

### Import / Export
- POST /api/products/import
- GET /api/products/export

---

## 8. Frontend Responsibilities

- Authentication flow (login, refresh token)
- Product list & detail view
- Product form (dynamic custom attribute)
- Import & export trigger
- Webhook & audit trail visualization (optional)

---

## 9. Success Criteria

- Product dapat dikelola tanpa perubahan schema saat menambah attribute baru
- Semua perubahan product tercatat di audit trail
- Import/export berjalan asynchronous
- Webhook terkirim saat event terjadi
- Codebase clean, konsisten, dan terstruktur

---

## 10. Risks & Considerations

- Validasi custom attribute harus konsisten
- Payload webhook perlu dijaga backward compatibility
- Import data besar memerlukan queue tuning

---

## 11. Future Improvements

- Webhook retry & signature verification
- Role-based access control
- Versioning custom attribute
- Event streaming (Kafka / RabbitMQ)

