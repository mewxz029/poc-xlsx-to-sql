# Excel to SQL POC

A proof-of-concept application for bulk importing serial codes from Excel files directly into a SQLite database using Prisma ORM.

## Tech Stack

- **Frontend**: Vue 3 + TypeScript + Vite
- **Backend**: Bun + Elysia
- **Database**: SQLite + Prisma ORM
- **Excel Processing**: xlsx library

## Features

### Upload Page
- Drag-and-drop multiple Excel files (.xlsx, .xls)
- SKU name input per batch of files
- Tier selection (1, 2, or 3) with automatic point assignment:
  - Tier 1 → 150 points
  - Tier 2 → 100 points
  - Tier 3 → 50 points
- Direct database insertion via Prisma (no SQL file generation)
- Duplicate detection and error handling
- Real-time statistics display (total codes, by SKU, by tier)

### Search Page
- Search for multiple serial codes at once
- Support for multiple input formats (newline, comma, or space-separated)
- View all codes in database with pagination (50 per page)
- Display full details: code, SKU name, tier, points, created date
- Export search results to CSV
- Color-coded tier badges (Gold/Silver/Bronze)

## Database Schema

```typescript
model SerialCode {
  id        Int      @id @default(autoincrement())
  code      String   @unique
  skuName   String
  tier      Int      // 1, 2, or 3
  point     Int      // 150, 100, or 50
  createdAt DateTime @default(now())
}
```

## Docker Setup (Recommended)

### Production Mode (Nginx + Built Frontend)

The application uses **Nginx** to serve the built frontend and proxy API requests to the backend.

```bash
# Build and start containers
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build

# Stop containers
docker-compose down
```

Access the application at **http://localhost**

**Architecture**:
- **Frontend**: Static files served by Nginx on port 80
- **Backend**: Elysia API server (internal, accessed via `/api` proxy)
- **Database**: SQLite persisted in `./data` directory

### Development Mode (Hot Reload)

For development with hot reload:

```bash
# Start development server
docker-compose -f docker-compose.dev.yml up --build

# Stop development server
docker-compose -f docker-compose.dev.yml down
```

Access:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## Local Setup (Without Docker)

1. **Install dependencies**:
   ```bash
   bun install
   ```

2. **Set up the database**:
   ```bash
   bun run prisma:generate
   bun run prisma:migrate
   ```

3. **Update environment**:
   ```bash
   # For local development, update .env
   echo "VITE_API_URL=http://localhost:3000" > .env
   ```

4. **Run the application**:
   ```bash
   # Run both frontend and backend
   bun run dev

   # Or run separately:
   bun run dev:backend  # Backend on port 3000
   bun run dev:frontend # Frontend on port 5173
   ```

## Usage

### Upload Page
1. Open the application in your browser:
   - **Docker Production**: http://localhost
   - **Docker Dev / Local**: http://localhost:5173
2. Click on "Upload" tab (default page)
3. Enter a SKU name for the batch
4. Select product tier (1, 2, or 3)
5. Drag and drop Excel files or click "Browse Files"
6. Click "Import to Database"
7. View upload results and database statistics

### Search Page
1. Click on "Search" tab in navigation
2. **Option A - Search specific codes**:
   - Enter serial codes in the textarea (one per line, or comma/space-separated)
   - Click "Search Codes"
3. **Option B - View all codes**:
   - Click "Load All Codes" to see all serial codes in database
4. Use pagination controls to navigate through results
5. Click "Export to CSV" to download search results

## Excel File Format

The application reads serial codes from **column A** of each Excel file. Example:

```
| A (Serial Code) |
|-----------------|
| SER-001         |
| SER-002         |
| SER-003         |
```

## API Endpoints

### POST /upload
Upload Excel files and import serial codes.

**Request (multipart/form-data)**:
- `files`: Array of Excel files
- `skuName`: SKU name for the batch
- `tier`: Product tier (1, 2, or 3)

**Response**:
```json
{
  "success": true,
  "inserted": 100,
  "duplicates": 5,
  "errors": 0,
  "details": {
    "duplicateCodes": ["SER-001", "SER-002"],
    "errorMessages": []
  }
}
```

### GET /stats
Get database statistics.

**Response**:
```json
{
  "success": true,
  "total": 1000,
  "bySku": [
    { "skuName": "SKU-001", "_count": 500 }
  ],
  "byTier": [
    { "tier": 1, "_count": 300 },
    { "tier": 2, "_count": 400 },
    { "tier": 3, "_count": 300 }
  ]
}
```

### POST /search
Search for multiple serial codes.

**Request (JSON)**:
```json
{
  "codes": ["SER-001", "SER-002", "SER-003"]
}
```

**Response**:
```json
{
  "success": true,
  "codes": [
    {
      "id": 1,
      "code": "SER-001",
      "skuName": "Product-A",
      "tier": 1,
      "point": 150,
      "createdAt": "2025-10-16T16:27:27.788Z"
    }
  ],
  "total": 1
}
```

### GET /all-codes
Get all serial codes (with optional pagination).

**Query Parameters**:
- `limit` (optional): Number of records to return (default: 1000)
- `offset` (optional): Number of records to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "codes": [
    {
      "id": 1,
      "code": "SER-001",
      "skuName": "Product-A",
      "tier": 1,
      "point": 150,
      "createdAt": "2025-10-16T16:27:27.788Z"
    }
  ],
  "total": 5
}
```

## Performance Optimization

The application is optimized to handle **large Excel files with 200k+ rows**:

### Batch Processing
- Processes inserts in batches of **1,000 codes** at a time
- Uses Prisma's `createMany` for bulk inserts (much faster than individual inserts)
- Pre-checks for existing codes to avoid unnecessary database operations

### Duplicate Handling
- Removes duplicate codes within the uploaded batch before processing
- Checks database for existing codes in batches
- Skips duplicates automatically with `skipDuplicates: true`

### Memory Efficiency
- Processes Excel files in streams
- Batch processing prevents memory overflow
- Only returns first 100 duplicate codes in response (total count still provided)

### Performance Metrics
- **200,000 codes**: Processes in batches of 1,000 (~200 batches)
- Database operations are optimized with batch queries
- Console logging shows progress for each batch

### Testing Large Files
Generate a test file with 200k rows:
```bash
bun run generate-large-test-file.ts
```

This creates `test-200k-codes.xlsx` (~12.77 MB) for performance testing.

## Development Commands

```bash
# Install dependencies
bun install

# Run development servers
bun run dev

# Run backend only
bun run dev:backend

# Run frontend only
bun run dev:frontend

# Build for production
bun run build

# Prisma commands
bun run prisma:generate  # Generate Prisma Client
bun run prisma:migrate   # Run migrations
bun run prisma:studio    # Open Prisma Studio

# Generate test file with 200k rows
bun run generate-large-test-file.ts
```

## Important Notes

- This is a **local development POC** only
- **Not intended for internet deployment**
- Database file (`prisma/dev.db`) is created automatically
- Duplicate serial codes are automatically detected and skipped
- All timestamps are recorded in UTC
- **Supports files with 200k+ rows** using batch processing
- Progress indicators show upload status for large files

## License

MIT
