# Dokumentasi Teknis - Modul Product Management

> Dokumentasi teknis untuk sistem manajemen produk dengan fitur custom attribute, import/export, dan audit trail

---

## 📋 Daftar Isi

1. [Gambaran Umum](#gambaran-umum)
2. [Struktur Data](#struktur-data)
3. [Entity Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
4. [Alur Proses Utama](#alur-proses-utama)
5. [Cara Kerja Custom Attribute](#cara-kerja-custom-attribute)
6. [Fitur Pencarian, Sort, dan Filter](#fitur-pencarian-sort-dan-filter)
7. [Import & Export](#import--export)
8. [Contoh API Response](#contoh-api-response)

---

## Gambaran Umum

Sistem ini adalah aplikasi manajemen produk berbasis web yang dibangun dengan:

**Backend:**
- Laravel 12 (PHP)
- MySQL/PostgreSQL
- Redis (untuk queue)
- JWT Authentication

**Frontend:**
- React 18 + TypeScript
- TanStack React Query
- Zustand (state management)
- shadcn/ui components
- Axios

**Fitur Utama:**
- ✅ CRUD Produk dengan UUID
- ✅ Custom Attributes (atribut dinamis)
- ✅ Import/Export CSV (async dengan queue)
- ✅ Audit Trail (tracking perubahan)
- ✅ Search, Sort, Filter dengan pagination
- ✅ Webhook notifications

---

## Struktur Data

### 1. Tabel `products`

Tabel utama yang menyimpan data produk.

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | BIGINT | Primary key (auto increment) |
| `uuid` | VARCHAR(36) | UUID untuk public identifier |
| `name` | VARCHAR(255) | Nama produk |
| `sku` | VARCHAR(255) | Stock Keeping Unit (unique) |
| `description` | TEXT | Deskripsi produk (nullable) |
| `status` | VARCHAR(50) | Status: 'draft' atau 'published' |
| `custom_attributes` | JSON | Atribut dinamis dalam format JSON |
| `created_at` | TIMESTAMP | Waktu dibuat |
| `updated_at` | TIMESTAMP | Waktu diupdate |
| `deleted_at` | TIMESTAMP | Waktu dihapus (soft delete) |

**Index:**
- `uuid` → UNIQUE
- `sku` → UNIQUE
- `status` → INDEX
- `deleted_at` → INDEX

**Contoh Data:**
```json
{
  "id": 1,
  "uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
  "name": "Laptop Gaming ASUS ROG",
  "sku": "LAPTOP-ROG-001",
  "description": "Laptop gaming dengan spesifikasi tinggi",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "weight": "2.5kg",
    "warranty": "2 years",
    "processor": "Intel i9"
  },
  "created_at": "2025-12-19 10:00:00",
  "updated_at": "2025-12-19 12:30:00",
  "deleted_at": null
}
```

---

### 2. Tabel `audits`

Menyimpan history perubahan pada produk untuk tracking.

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | BIGINT | Primary key |
| `action` | VARCHAR(50) | Tipe aksi: create, update, delete, duplicate, import |
| `product_id` | BIGINT | Foreign key ke products.id |
| `product_uuid` | VARCHAR(36) | UUID produk untuk referensi |
| `before_data` | JSON | Data sebelum perubahan (nullable) |
| `after_data` | JSON | Data setelah perubahan |
| `created_at` | TIMESTAMP | Waktu audit dibuat |

**Index:**
- `product_uuid` → INDEX
- `action` → INDEX
- `created_at` → INDEX

**Contoh Data:**
```json
{
  "id": 523,
  "action": "update",
  "product_id": 1,
  "product_uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
  "before_data": {
    "name": "Laptop Gaming ASUS",
    "status": "draft"
  },
  "after_data": {
    "name": "Laptop Gaming ASUS ROG",
    "status": "published"
  },
  "created_at": "2025-12-19 12:30:00"
}
```

---

### 3. Tabel `users`

Pengguna sistem (untuk authentication).

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | BIGINT | Primary key |
| `name` | VARCHAR(255) | Nama user |
| `email` | VARCHAR(255) | Email (unique) |
| `password` | VARCHAR(255) | Password (hashed) |
| `created_at` | TIMESTAMP | |
| `updated_at` | TIMESTAMP | |

---

### 4. Tabel `refresh_tokens`

Untuk JWT refresh token mechanism.

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | BIGINT | Primary key |
| `user_id` | BIGINT | Foreign key ke users.id |
| `token` | VARCHAR(500) | Refresh token (hashed) |
| `expires_at` | TIMESTAMP | Waktu kadaluarsa |
| `created_at` | TIMESTAMP | |

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ audits : creates
    users ||--o{ refresh_tokens : owns
    products ||--o{ audits : "tracked by"
    
    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        timestamp created_at
        timestamp updated_at
    }
    
    products {
        bigint id PK
        varchar uuid UK "Public identifier"
        varchar name
        varchar sku UK
        text description
        varchar status
        json custom_attributes "Dynamic fields"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    
    audits {
        bigint id PK
        varchar action
        bigint product_id FK
        varchar product_uuid
        json before_data
        json after_data
        timestamp created_at
    }
    
    refresh_tokens {
        bigint id PK
        bigint user_id FK
        varchar token
        timestamp expires_at
        timestamp created_at
    }
```

**Penjelasan Relasi:**
- **Users → Audits**: One-to-Many (1 user bisa buat banyak audit)
- **Products → Audits**: One-to-Many (1 produk punya banyak audit trail)
- **Users → Refresh Tokens**: One-to-Many (1 user punya banyak token)

---

## Alur Proses Utama

### 1. Alur Authentication

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database
    
    User->>Frontend: Input email & password
    Frontend->>Backend: POST /api/v1/auth/login
    Backend->>Database: Cek credentials
    Database-->>Backend: User data
    Backend->>Backend: Generate JWT tokens
    Backend-->>Frontend: {access_token, refresh_token}
    Frontend->>Frontend: Simpan tokens di Zustand
    Frontend-->>User: Redirect ke dashboard
```

**Step by step:**
1. User input email dan password di form login
2. Frontend kirim POST request ke `/api/v1/auth/login`
3. Backend validasi credentials dengan database
4. Kalau valid, backend generate JWT access token dan refresh token
5. Token dikembalikan ke frontend
6. Frontend simpan token di Zustand state management
7. User diredirect ke halaman products

---

### 2. Alur Create Product

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Service
    participant Database
    participant Queue
    
    User->>Frontend: Isi form product
    Frontend->>Backend: POST /api/v1/products
    Backend->>Service: ProductService.create()
    Service->>Service: Generate UUID
    Service->>Database: Insert product
    Database-->>Service: Product created
    Service->>Database: Insert audit (action: create)
    Service->>Queue: Dispatch webhook job
    Service-->>Backend: Return product
    Backend-->>Frontend: JSON response
    Frontend-->>User: Toast success + redirect
```

**Step by step:**
1. User mengisi form (name, SKU, description, status, custom attributes)
2. Frontend kirim POST request dengan payload JSON
3. Backend controller terima request, validasi via FormRequest
4. ProductService generate UUID baru untuk produk
5. Data disimpan ke database (tabel products)
6. Audit trail dibuat dengan action "create"
7. Webhook job di-queue untuk notifikasi eksternal
8. Response JSON dikembalikan ke frontend
9. Frontend tampilkan toast success dan redirect ke list products

---

### 3. Alur Update Product

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Service
    participant Database
    
    User->>Frontend: Edit product form
    Frontend->>Backend: PUT /api/v1/products/{uuid}
    Backend->>Backend: Route model binding by UUID
    Backend->>Service: ProductService.update()
    Service->>Database: Fetch current data
    Service->>Service: Compare before & after
    Service->>Database: Update product
    Service->>Database: Insert audit (before_data, after_data)
    Service->>Queue: Dispatch webhook job
    Service-->>Backend: Updated product
    Backend-->>Frontend: JSON response
    Frontend-->>User: Toast success
```

**Keunikan Update:**
- Menggunakan UUID di URL, bukan integer ID
- Menyimpan data "before" dan "after" di audit trail
- Hanya field yang berubah yang dicatat di audit

---

### 4. Alur Import Products (Async)

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Queue
    participant ImportJob
    participant Database
    
    User->>Frontend: Upload CSV file
    Frontend->>Backend: POST /api/v1/products/import
    Backend->>Backend: Simpan file ke storage
    Backend->>Queue: Dispatch ProcessImport job
    Backend-->>Frontend: {message: "Import queued"}
    Frontend-->>User: Toast: file sedang diproses
    
    Note over Queue,ImportJob: Background Processing
    Queue->>ImportJob: Execute job
    ImportJob->>ImportJob: Baca CSV, validate
    ImportJob->>Database: Batch insert (100 rows/batch)
    ImportJob->>Database: Insert audit untuk setiap product
    ImportJob-->>Queue: Job completed
```

**Kenapa Async?**
- File CSV bisa berisi ribuan baris
- Proses sinkron akan timeout
- Queue memungkinkan proses background
- User tidak perlu menunggu

---

### 5. Alur Export Products (Async)

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Queue
    participant ExportJob
    participant Storage
    
    User->>Frontend: Klik tombol Export
    Frontend->>Backend: GET /api/v1/products/export
    Backend->>Queue: Dispatch ProcessExport job
    Backend-->>Frontend: Blob CSV data
    Frontend->>Frontend: Auto download file
    Frontend-->>User: Toast: export queued
    
    Note over Queue,ExportJob: Background Processing
    Queue->>ExportJob: Execute job
    ExportJob->>Database: Fetch products (chunked)
    ExportJob->>Storage: Generate CSV file
    ExportJob-->>Storage: products_20251219_153000.csv
```

---

## Cara Kerja Custom Attribute

### Konsep

Custom attributes memungkinkan setiap produk punya field tambahan yang berbeda-beda **tanpa perlu ubah struktur database**.

Disimpan dalam kolom `custom_attributes` dengan tipe **JSON**.

### Contoh Use Case

**Produk Elektronik:**
```json
{
  "processor": "Intel i9",
  "ram": "32GB",
  "storage": "1TB SSD",
  "warranty": "2 years"
}
```

**Produk Fashion:**
```json
{
  "size": "L",
  "color": "Blue",
  "material": "Cotton",
  "gender": "Male"
}
```

**Produk Makanan:**
```json
{
  "weight": "500g",
  "expired_date": "2026-12-31",
  "halal": true,
  "allergen": "Nuts"
}
```

### Implementasi Backend

**1. Penyimpanan**

```php
// Di ProductController
$data = $request->only(['name', 'sku', 'description', 'status', 'custom_attributes']);

// custom_attributes sudah dalam bentuk array
// Laravel otomatis convert ke JSON saat save
$product = Product::create($data);
```

**2. Casting**

```php
// Di Model Product
protected $casts = [
    'custom_attributes' => 'array', // Auto convert JSON <-> Array
];
```

**3. Query**

```php
// Cari produk dengan custom attribute tertentu
Product::whereJsonContains('custom_attributes->color', 'black')->get();
Product::where('custom_attributes->warranty', '2 years')->get();
```

### Implementasi Frontend

**1. Form Input**

User bisa menambah attribute secara dinamis:

```tsx
// State untuk custom attributes
const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: 'attrs',
});

// Tombol tambah attribute
<Button onClick={() => append({ key: '', type: 'string', value: '' })}>
  Add Attribute
</Button>

// Render setiap attribute
{fields.map((field, idx) => (
  <div key={field.id}>
    <Input {...register(`attrs.${idx}.key`)} placeholder="key" />
    <Select {...register(`attrs.${idx}.type`)}>
      <option value="string">String</option>
      <option value="number">Number</option>
      <option value="boolean">Boolean</option>
      <option value="date">Date</option>
    </Select>
    <Input {...register(`attrs.${idx}.value`)} placeholder="value" />
    <Button onClick={() => remove(idx)}>Remove</Button>
  </div>
))}
```

**2. Konversi Data**

Sebelum kirim ke backend, array attributes dikonversi jadi object:

```typescript
const custom: Record<string, any> = {};
values.attrs.forEach((a) => {
  let val = a.value;
  if (a.type === 'number') val = Number(val);
  if (a.type === 'boolean') val = (val === 'true');
  custom[a.key] = val;
});

const payload = {
  ...otherFields,
  custom_attributes: custom
};
```

**Hasil:**
```json
{
  "name": "Laptop",
  "sku": "LAP001",
  "custom_attributes": {
    "color": "black",
    "weight": 2.5,
    "warranty": "2 years",
    "available": true
  }
}
```

---

## Fitur Pencarian, Sort, dan Filter

### 1. Pencarian (Search)

**Backend Implementation:**

```php
// Di ProductController
public function index(Request $request)
{
    $query = Product::query();
    
    // Search by name atau SKU
    if ($q = $request->query('q')) {
        $query->where('name', 'like', "%{$q}%")
              ->orWhere('sku', 'like', "%{$q}%");
    }
    
    return response()->json($query->paginate(15));
}
```

**Frontend Implementation:**

```typescript
// Debounced search (tunggu 500ms setelah user berhenti ngetik)
const [searchQuery, setSearchQuery] = useState('');
const [debouncedSearch, setDebouncedSearch] = useState('');

useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedSearch(searchQuery);
    setPage(1); // Reset ke halaman 1
  }, 500);
  return () => clearTimeout(timer);
}, [searchQuery]);
```

**Request:**
```
GET /api/v1/products?q=laptop&page=1&per_page=10
```

**Keuntungan Debouncing:**
- Mengurangi jumlah API calls
- User bisa mengetik tanpa lag
- Server tidak overload

---

### 2. Sorting

**Backend Implementation:**

```php
public function index(Request $request)
{
    $query = Product::query();
    
    // Sorting
    $sortField = $request->query('sort', 'created_at');
    $sortOrder = $request->query('order', 'desc');
    
    // Validasi field (prevent SQL injection)
    $allowedFields = ['name', 'sku', 'status', 'created_at', 'updated_at'];
    if (in_array($sortField, $allowedFields)) {
        $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
    }
    
    return response()->json($query->paginate(15));
}
```

**Frontend Implementation:**

```typescript
const [sortField, setSortField] = useState<SortField>('created_at');
const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

// Toggle sort saat klik header
const handleSort = (field: SortField) => {
  if (sortField === field) {
    // Kalau field sama, toggle asc/desc
    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
  } else {
    // Kalau field baru, set asc
    setSortField(field);
    setSortOrder('asc');
  }
};
```

**Request:**
```
GET /api/v1/products?sort=name&order=asc&page=1
```

**Visual Indicator:**

```tsx
// Tampilkan icon di table header
const getSortIcon = (field: SortField) => {
  if (sortField !== field) return <ArrowUpDown />; // Tidak active
  return sortOrder === 'asc' ? <ArrowUp /> : <ArrowDown />;
};
```

---

### 3. Pagination

**Backend (Laravel):**

```php
$perPage = (int) $request->query('per_page', 15);
return response()->json($query->paginate($perPage));
```

**Response Structure:**
```json
{
  "data": [...],          // Array of products
  "current_page": 2,      // Halaman sekarang
  "last_page": 10,        // Halaman terakhir
  "per_page": 15,         // Item per halaman
  "total": 142,           // Total item
  "from": 16,             // Item pertama di halaman ini
  "to": 30                // Item terakhir di halaman ini
}
```

**Frontend Implementation:**

```typescript
const [page, setPage] = useState(1);
const perPage = 10;

// Build query params
const queryParams = new URLSearchParams({
  page: page.toString(),
  per_page: perPage.toString(),
  q: debouncedSearch,
  sort: sortField,
  order: sortOrder,
});

// Fetch data
const { data } = useGet(
  ['products', page, debouncedSearch, sortField, sortOrder],
  `/products?${queryParams.toString()}`
);

// Pagination controls
<Button onClick={() => setPage(p => p - 1)} disabled={currentPage === 1}>
  Previous
</Button>
<Button onClick={() => setPage(p => p + 1)} disabled={currentPage === lastPage}>
  Next
</Button>
```

**Smart Page Numbers:**

Tampilkan 5 halaman di sekitar current page:

```typescript
// Jika di halaman 7 dari 20, tampilkan: 5, 6, [7], 8, 9
// Jika di halaman 2 dari 20, tampilkan: 1, [2], 3, 4, 5
```

---

### 4. Filter (Future Enhancement)

Saat ini belum diimplementasi, tapi bisa ditambahkan:

```php
// Filter by status
if ($status = $request->query('status')) {
    $query->where('status', $status);
}

// Filter by custom attribute
if ($color = $request->query('color')) {
    $query->whereJsonContains('custom_attributes->color', $color);
}
```

**Request:**
```
GET /api/v1/products?status=published&color=black
```

---

## Import & Export

### Format File CSV

#### 1. Format Export

**Header Row:**
```csv
id,name,sku,description,status,custom_attributes,created_at,updated_at
```

**Data Rows:**
```csv
1,"Laptop Gaming ASUS ROG","LAPTOP-ROG-001","Laptop gaming dengan spesifikasi tinggi","published","{""color"":""black"",""weight"":""2.5kg""}","2025-12-19 10:00:00","2025-12-19 12:30:00"
2,"Mouse Wireless Logitech","MOUSE-LOG-001","Mouse wireless ergonomis","draft","{""color"":""white"",""dpi"":""16000""}","2025-12-19 11:00:00","2025-12-19 11:00:00"
```

**Catatan:**
- `custom_attributes` dalam format JSON yang di-escape
- Date dalam format `Y-m-d H:i:s`
- String dengan koma harus dalam quotes

---

#### 2. Format Import

**Opsi A: Tanpa Custom Attributes**

```csv
name,sku,description,status
"Keyboard Mechanical","KEYBOARD-001","Keyboard gaming RGB","published"
"Monitor 4K","MONITOR-001","Monitor 27 inch","draft"
```

**Opsi B: Dengan Custom Attributes**

Gunakan prefix `custom_` untuk custom attribute:

```csv
name,sku,description,status,custom_color,custom_weight,custom_warranty
"Laptop Gaming","LAP-001","Gaming laptop","published","black","2.5kg","2 years"
"Mouse Gaming","MOUSE-001","Gaming mouse","published","red","150g","1 year"
```

**Hasil di Database:**

```json
{
  "name": "Laptop Gaming",
  "sku": "LAP-001",
  "custom_attributes": {
    "color": "black",
    "weight": "2.5kg",
    "warranty": "2 years"
  }
}
```

---

### Cara Kerja Import (Detail)

**1. Upload File**

```typescript
// Frontend
const formData = new FormData();
formData.append('file', file);

await axios.post('/products/import', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
```

**2. Backend Processing**

```php
// ImportController
public function import(Request $request)
{
    // Validasi file
    $request->validate([
        'file' => 'required|file|mimes:csv',
    ]);
    
    // Simpan file ke storage
    $path = $request->file('file')->store('imports');
    
    // Queue job
    ProcessImport::dispatch($path);
    
    return response()->json(['message' => 'Import queued'], 202);
}
```

**3. Queue Job Processing**

```php
// ProcessImport Job
public function handle()
{
    // Buka file CSV
    $handle = fopen(Storage::path($this->path), 'r');
    $header = fgetcsv($handle); // Baca header
    
    $batch = [];
    while (($row = fgetcsv($handle)) !== false) {
        // Combine header dengan row data
        $data = array_combine($header, $row);
        
        // Parse custom attributes
        $custom = [];
        foreach ($data as $col => $val) {
            if (str_starts_with($col, 'custom_')) {
                $key = substr($col, 7); // Remove 'custom_' prefix
                $custom[$key] = $val;
            }
        }
        
        $productRow = [
            'name' => $data['name'],
            'sku' => $data['sku'],
            'description' => $data['description'] ?? null,
            'status' => $data['status'] ?? 'draft',
            'custom_attributes' => json_encode($custom),
        ];
        
        $batch[] = $productRow;
        
        // Insert per 100 rows
        if (count($batch) >= 100) {
            $this->insertBatch($batch);
            $batch = [];
        }
    }
    
    // Insert sisa
    if (!empty($batch)) {
        $this->insertBatch($batch);
    }
}
```

**4. Validasi & Deduplication**

```php
protected function insertBatch(array $batch)
{
    // Ambil SKU yang sudah ada
    $skus = array_column($batch, 'sku');
    $existing = Product::whereIn('sku', $skus)->pluck('sku')->all();
    
    // Filter hanya SKU baru
    $filtered = array_filter($batch, function($row) use ($existing) {
        return !in_array($row['sku'], $existing);
    });
    
    if (empty($filtered)) return;
    
    // Insert
    DB::table('products')->insert($filtered);
    
    // Buat audit trail
    $inserted = Product::whereIn('sku', array_column($filtered, 'sku'))->get();
    foreach ($inserted as $p) {
        Audit::create([
            'action' => 'import',
            'product_id' => $p->id,
            'product_uuid' => $p->uuid,
            'before_data' => null,
            'after_data' => $p->toArray(),
        ]);
    }
}
```

---

### Cara Kerja Export (Detail)

**1. Request Export**

```typescript
// Frontend
const blob = await exportProducts();
const url = window.URL.createObjectURL(blob);
const link = document.createElement('a');
link.href = url;
link.download = `products_export_${new Date().toISOString().split('T')[0]}.csv`;
link.click();
```

**2. Backend Processing**

```php
// ImportController
public function export(Request $request)
{
    $options = $request->only(['q', 'filters']);
    ProcessExport::dispatch($options);
    
    // Return as blob untuk immediate download
    return response()->json(['message' => 'Export queued'], 202);
}
```

**3. Generate CSV**

```php
// ProcessExport Job
public function handle()
{
    $filename = 'exports/products_' . Carbon::now()->format('Ymd_His') . '.csv';
    $handle = fopen(Storage::path($filename), 'w');
    
    // Write header
    fputcsv($handle, ['id', 'name', 'sku', 'description', 'status', 'custom_attributes', 'created_at', 'updated_at']);
    
    // Write data (chunked untuk performa)
    Product::chunk(200, function ($products) use ($handle) {
        foreach ($products as $p) {
            fputcsv($handle, [
                $p->id,
                $p->name,
                $p->sku,
                $p->description,
                $p->status,
                json_encode($p->custom_attributes), // Convert array ke JSON
                $p->created_at->toDateTimeString(),
                $p->updated_at->toDateTimeString(),
            ]);
        }
    });
    
    fclose($handle);
}
```

---

## Contoh API Response

### 1. Login

**Request:**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@moovr.com",
  "password": "password123"
}
```

**Response Success (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": {
    "id": 1,
    "name": "Admin",
    "email": "admin@moovr.com"
  }
}
```

**Response Error (401):**
```json
{
  "message": "Invalid credentials"
}
```

---

### 2. Get Products (List dengan Pagination)

**Request:**
```http
GET /api/v1/products?page=2&per_page=10&q=laptop&sort=name&order=asc
Authorization: Bearer {access_token}
```

**Response (200):**
```json
{
  "data": [
    {
      "id": 5,
      "uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
      "name": "Laptop ASUS ROG",
      "sku": "LAPTOP-ROG-001",
      "description": "Gaming laptop with high specs",
      "status": "published",
      "custom_attributes": {
        "color": "black",
        "weight": "2.5kg",
        "processor": "Intel i9",
        "ram": "32GB"
      },
      "created_at": "2025-12-19T10:00:00.000000Z",
      "updated_at": "2025-12-19T12:30:00.000000Z"
    },
    {
      "id": 12,
      "uuid": "a1b2c3d4-5e6f-7g8h-9i0j-k1l2m3n4o5p6",
      "name": "Laptop Dell XPS",
      "sku": "LAPTOP-DELL-001",
      "description": "Premium ultrabook",
      "status": "draft",
      "custom_attributes": {
        "color": "silver",
        "weight": "1.8kg"
      },
      "created_at": "2025-12-19T11:15:00.000000Z",
      "updated_at": "2025-12-19T11:15:00.000000Z"
    }
  ],
  "current_page": 2,
  "last_page": 5,
  "per_page": 10,
  "total": 47,
  "from": 11,
  "to": 20
}
```

---

### 3. Get Single Product

**Request:**
```http
GET /api/v1/products/9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f
Authorization: Bearer {access_token}
```

**Response (200):**
```json
{
  "id": 5,
  "uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
  "name": "Laptop ASUS ROG",
  "sku": "LAPTOP-ROG-001",
  "description": "Gaming laptop with high specs",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "weight": "2.5kg",
    "processor": "Intel i9",
    "ram": "32GB",
    "warranty": "2 years"
  },
  "created_at": "2025-12-19T10:00:00.000000Z",
  "updated_at": "2025-12-19T12:30:00.000000Z"
}
```

**Response Error (404):**
```json
{
  "message": "No query results for model [App\\Models\\Product] 9d3e5a82..."
}
```

---

### 4. Create Product

**Request:**
```http
POST /api/v1/products
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "name": "Mouse Gaming Logitech",
  "sku": "MOUSE-LOG-001",
  "description": "Wireless gaming mouse",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "dpi": "16000",
    "wireless": true,
    "battery": "70 hours"
  }
}
```

**Response (201):**
```json
{
  "id": 48,
  "uuid": "f6e5d4c3-b2a1-9c8d-7e6f-5g4h3i2j1k0l",
  "name": "Mouse Gaming Logitech",
  "sku": "MOUSE-LOG-001",
  "description": "Wireless gaming mouse",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "dpi": "16000",
    "wireless": true,
    "battery": "70 hours"
  },
  "created_at": "2025-12-19T23:30:00.000000Z",
  "updated_at": "2025-12-19T23:30:00.000000Z"
}
```

**Response Error (422):**
```json
{
  "message": "The sku has already been taken.",
  "errors": {
    "sku": [
      "The sku has already been taken."
    ]
  }
}
```

---

### 5. Update Product

**Request:**
```http
PUT /api/v1/products/f6e5d4c3-b2a1-9c8d-7e6f-5g4h3i2j1k0l
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "name": "Mouse Gaming Logitech G502",
  "sku": "MOUSE-LOG-001",
  "description": "Wireless gaming mouse with RGB",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "dpi": "25600",
    "wireless": true,
    "battery": "120 hours",
    "rgb": true
  }
}
```

**Response (200):**
```json
{
  "id": 48,
  "uuid": "f6e5d4c3-b2a1-9c8d-7e6f-5g4h3i2j1k0l",
  "name": "Mouse Gaming Logitech G502",
  "sku": "MOUSE-LOG-001",
  "description": "Wireless gaming mouse with RGB",
  "status": "published",
  "custom_attributes": {
    "color": "black",
    "dpi": "25600",
    "wireless": true,
    "battery": "120 hours",
    "rgb": true
  },
  "created_at": "2025-12-19T23:30:00.000000Z",
  "updated_at": "2025-12-19T23:35:00.000000Z"
}
```

---

### 6. Delete Product (Soft Delete)

**Request:**
```http
DELETE /api/v1/products/f6e5d4c3-b2a1-9c8d-7e6f-5g4h3i2j1k0l
Authorization: Bearer {access_token}
```

**Response (204):**
```
(No content)
```

---

### 7. Duplicate Product

**Request:**
```http
POST /api/v1/products/9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f/duplicate
Authorization: Bearer {access_token}
```

**Response (201):**
```json
{
  "id": 49,
  "uuid": "b7c8d9e0-f1g2-h3i4-j5k6-l7m8n9o0p1q2",
  "name": "Laptop ASUS ROG (Copy)",
  "sku": "LAPTOP-ROG-001-COPY-1734643200",
  "description": "Gaming laptop with high specs",
  "status": "draft",
  "custom_attributes": {
    "color": "black",
    "weight": "2.5kg",
    "processor": "Intel i9",
    "ram": "32GB",
    "warranty": "2 years"
  },
  "created_at": "2025-12-19T23:40:00.000000Z",
  "updated_at": "2025-12-19T23:40:00.000000Z"
}
```

**Catatan:**
- Nama ditambah suffix "(Copy)"
- SKU ditambah timestamp untuk uniqueness
- Status otomatis jadi "draft"
- Custom attributes ikut ter-copy

---

### 8. Get Product Audits

**Request:**
```http
GET /api/v1/products/9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f/audits
Authorization: Bearer {access_token}
```

**Response (200):**
```json
[
  {
    "id": 523,
    "action": "update",
    "product_id": 5,
    "product_uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
    "before_data": {
      "name": "Laptop ASUS",
      "status": "draft",
      "custom_attributes": {
        "color": "black"
      }
    },
    "after_data": {
      "name": "Laptop ASUS ROG",
      "status": "published",
      "custom_attributes": {
        "color": "black",
        "processor": "Intel i9"
      }
    },
    "created_at": "2025-12-19T12:30:00.000000Z"
  },
  {
    "id": 401,
    "action": "create",
    "product_id": 5,
    "product_uuid": "9d3e5a82-7c4b-4a1d-9f3e-8c2b1a4d5e6f",
    "before_data": null,
    "after_data": {
      "name": "Laptop ASUS",
      "sku": "LAPTOP-ROG-001",
      "status": "draft"
    },
    "created_at": "2025-12-19T10:00:00.000000Z"
  }
]
```

---

### 9. Import Products

**Request:**
```http
POST /api/v1/products/import
Authorization: Bearer {access_token}
Content-Type: multipart/form-data

file: products.csv
```

**Response (202):**
```json
{
  "message": "Import queued"
}
```

**Catatan:**
- Status 202 = Accepted (sedang diproses)
- File akan diproses secara async
- Check Laravel logs untuk status processing

---

### 10. Export Products

**Request:**
```http
GET /api/v1/products/export
Authorization: Bearer {access_token}
```

**Response (202):**
```json
{
  "message": "Export queued"
}
```

**Setelah Job Selesai:**
File CSV akan tersimpan di `storage/app/exports/products_20251219_234500.csv`

---