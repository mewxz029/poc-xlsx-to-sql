import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import { PrismaClient } from '../../generated/prisma'
import * as XLSX from 'xlsx'

const prisma = new PrismaClient()

// Configuration
const BATCH_SIZE = 1000 // Process 1000 codes at a time for optimal performance
const MAX_DUPLICATE_DETAILS = 100 // Only return first 100 duplicate codes in response

const app = new Elysia()
  .use(cors())
  .post('/upload', async ({ body }) => {
    try {
      const { files, skuName, tier: tierRaw } = body as {
        files: File | File[]
        skuName: string
        tier: string | number
      }

      // Normalize files to always be an array
      const fileArray = Array.isArray(files) ? files : [files]

      // Parse tier (FormData sends as string)
      const tier = typeof tierRaw === 'string' ? parseInt(tierRaw, 10) : Number(tierRaw)

      console.log('Tier value:', tier, 'Type:', typeof tier)

      // Determine points based on tier
      const pointsMap: Record<number, number> = {
        1: 150,
        2: 100,
        3: 50
      }

      const point = pointsMap[tier]
      if (!point || isNaN(tier)) {
        return {
          success: false,
          error: `Invalid tier. Must be 1, 2, or 3. Received: ${tierRaw} (type: ${typeof tierRaw})`
        }
      }

      const allCodes: string[] = []
      const errors: string[] = []

      // Process each Excel file
      for (const file of fileArray) {
        try {
          const arrayBuffer = await file.arrayBuffer()
          const workbook = XLSX.read(arrayBuffer, { type: 'array' })

          // Get first sheet
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]

          // Parse sheet data
          const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][]

          // Extract codes from column A (skip header if exists)
          for (let i = 0; i < data.length; i++) {
            const code = data[i][0]
            if (code !== null && code !== undefined) {
              // Convert to string and trim (handles both string and number values from Excel)
              const codeStr = String(code).trim()
              if (codeStr) {
                allCodes.push(codeStr)
              }
            }
          }
        } catch (error) {
          errors.push(`Error processing file ${file.name}: ${error}`)
        }
      }

      if (allCodes.length === 0) {
        return {
          success: false,
          error: 'No valid codes found in uploaded files'
        }
      }

      console.log(`Processing ${allCodes.length} codes...`)

      // Remove duplicates within the uploaded batch
      const uniqueCodes = [...new Set(allCodes)]
      console.log(`Unique codes: ${uniqueCodes.length}`)

      // Batch processing
      let insertedCount = 0
      let duplicateCount = 0
      const duplicates: string[] = []

      // Process in batches for better performance
      for (let i = 0; i < uniqueCodes.length; i += BATCH_SIZE) {
        const batch = uniqueCodes.slice(i, i + BATCH_SIZE)
        console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(uniqueCodes.length / BATCH_SIZE)} (${batch.length} codes)`)

        try {
          // Check which codes already exist
          const existingCodes = await prisma.serialCode.findMany({
            where: {
              code: { in: batch }
            },
            select: { code: true }
          })

          const existingCodesSet = new Set(existingCodes.map(c => c.code))
          const newCodes = batch.filter(code => !existingCodesSet.has(code))

          duplicateCount += existingCodes.length
          duplicates.push(...existingCodes.map(c => c.code))

          // Bulk insert new codes using transaction (SQLite doesn't support createMany)
          if (newCodes.length > 0) {
            // Use transaction for atomic batch insert
            await prisma.$transaction(
              newCodes.map(code =>
                prisma.serialCode.create({
                  data: {
                    code: String(code),
                    skuName: String(skuName),
                    tier: Number(tier),
                    point: Number(point)
                  }
                })
              )
            )

            insertedCount += newCodes.length
            console.log(`Inserted ${newCodes.length} new codes in this batch`)
          }
        } catch (error: any) {
          errors.push(`Error processing batch starting at index ${i}: ${error.message}`)
          console.error(`Batch error:`, error)
        }
      }

      console.log(`Total inserted: ${insertedCount}, duplicates: ${duplicateCount}`)

      return {
        success: true,
        inserted: insertedCount,
        duplicates: duplicateCount,
        errors: errors.length,
        details: {
          duplicateCodes: duplicates.slice(0, MAX_DUPLICATE_DETAILS),
          duplicateCodesTotal: duplicates.length,
          errorMessages: errors
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  })
  .get('/stats', async () => {
    try {
      const total = await prisma.serialCode.count()
      const bySku = await prisma.serialCode.groupBy({
        by: ['skuName'],
        _count: true
      })
      const byTier = await prisma.serialCode.groupBy({
        by: ['tier'],
        _count: true
      })

      return {
        success: true,
        total,
        bySku,
        byTier
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  })
  .post('/search', async ({ body }) => {
    try {
      const { codes } = body as { codes: string[] }

      if (!codes || codes.length === 0) {
        return {
          success: false,
          error: 'No codes provided'
        }
      }

      const results = await prisma.serialCode.findMany({
        where: {
          code: {
            in: codes
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      })

      return {
        success: true,
        codes: results,
        total: results.length
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  })
  .get('/all-codes', async ({ query }) => {
    try {
      const limit = query.limit ? parseInt(query.limit as string) : 1000
      const offset = query.offset ? parseInt(query.offset as string) : 0

      const codes = await prisma.serialCode.findMany({
        take: limit,
        skip: offset,
        orderBy: {
          createdAt: 'desc'
        }
      })

      const total = await prisma.serialCode.count()

      return {
        success: true,
        codes,
        total
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  })
  .get('/', () => ({
    message: 'Excel to SQL POC API'
  }))
  .listen({
    hostname: '0.0.0.0',
    port: 3000
  })

console.log(
  `🦊 Elysia server is running at ${app.server?.hostname}:${app.server?.port}`
)
