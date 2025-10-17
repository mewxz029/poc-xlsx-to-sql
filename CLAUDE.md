# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Vue 3 + TypeScript + Bun + Elysia** proof-of-concept application for bulk importing serial codes from Excel files directly into a local database via Prisma. (SQLite)

**Main use case**: Import serial codes from multiple Excel files (`.xlsx`) with drag-and-drop support, and insert them directly into a database via Prisma ORM (local development only - not for internet deployment).

use elysia as backend server required.

The application is transitioning from SQL file generation to direct database insertion via Prisma:

### Database Schema
```typescript
type SerialCodes {
    code: string          // Serial number from Excel column A
    skuName: string       // SKU name per batch of files
    tier: 1 | 2 | 3      // Product tier
    point: 150 | 100 | 50 // Points (150 for tier 1, 100 for tier 2, 50 for tier 3)
}
```

### UI Changes Required
- Replace single product name input with **SKU name per batch** of files
- Implement **drag-and-drop** file upload (replacing current file input)
- Add tier selection (1, 2, or 3) which auto-determines points (150, 100, or 50)
- Replace SQL generation/download with direct Prisma database insertion
