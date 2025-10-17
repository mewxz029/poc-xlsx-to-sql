<script setup lang="ts">
import { ref, computed } from 'vue'

interface SerialCode {
  id: number
  code: string
  skuName: string
  tier: number
  point: number
  createdAt: string
}

interface SearchResult {
  success: boolean
  codes?: SerialCode[]
  total?: number
  error?: string
}

const searchInput = ref('')
const isSearching = ref(false)
const searchResult = ref<SearchResult | null>(null)
const allCodes = ref<SerialCode[]>([])
const currentPage = ref(1)
const pageSize = 50

const paginatedCodes = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return allCodes.value.slice(start, end)
})

const totalPages = computed(() => {
  return Math.ceil(allCodes.value.length / pageSize)
})

const handleSearch = async () => {
  const input = searchInput.value.trim()

  if (!input) {
    alert('Please enter serial codes to search')
    return
  }

  isSearching.value = true
  searchResult.value = null
  currentPage.value = 1

  try {
    // Split by newlines, commas, or spaces
    const codes = input
      .split(/[\n,\s]+/)
      .map(code => code.trim())
      .filter(code => code.length > 0)

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    const response = await fetch(`${apiUrl}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ codes })
    })

    const result = await response.json()
    searchResult.value = result

    if (result.success) {
      allCodes.value = result.codes || []
    }
  } catch (error: any) {
    searchResult.value = {
      success: false,
      error: error.message
    }
  } finally {
    isSearching.value = false
  }
}

const loadAllCodes = async () => {
  isSearching.value = true
  searchResult.value = null
  currentPage.value = 1
  searchInput.value = ''

  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    const response = await fetch(`${apiUrl}/all-codes`)
    const result = await response.json()
    searchResult.value = result

    if (result.success) {
      allCodes.value = result.codes || []
    }
  } catch (error: any) {
    searchResult.value = {
      success: false,
      error: error.message
    }
  } finally {
    isSearching.value = false
  }
}

const clearSearch = () => {
  searchInput.value = ''
  searchResult.value = null
  allCodes.value = []
  currentPage.value = 1
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
  }
}

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString()
}

const exportToCSV = () => {
  if (allCodes.value.length === 0) return

  const headers = ['Code', 'SKU Name', 'Tier', 'Points', 'Created At']
  const rows = allCodes.value.map(code => [
    code.code,
    code.skuName,
    code.tier.toString(),
    code.point.toString(),
    formatDate(code.createdAt)
  ])

  const csv = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `serial-codes-${Date.now()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="serial-list">
    <h2>Serial Code Search</h2>
    <p class="subtitle">Search for multiple serial codes or view all codes</p>

    <div class="search-section">
      <div class="search-controls">
        <div class="search-input-wrapper">
          <label for="searchInput">Enter Serial Codes</label>
          <textarea
            id="searchInput"
            v-model="searchInput"
            placeholder="Enter serial codes (one per line, or separated by commas/spaces)&#10;Example:&#10;SER-001&#10;SER-002&#10;SER-003"
            rows="6"
            :disabled="isSearching"
          ></textarea>
        </div>

        <div class="button-group">
          <button
            class="search-btn"
            @click="handleSearch"
            :disabled="isSearching || !searchInput.trim()"
          >
            {{ isSearching ? 'Searching...' : 'Search Codes' }}
          </button>
          <button
            class="all-btn"
            @click="loadAllCodes"
            :disabled="isSearching"
          >
            {{ isSearching ? 'Loading...' : 'Load All Codes' }}
          </button>
          <button
            class="clear-btn"
            @click="clearSearch"
            :disabled="isSearching || (!searchInput && allCodes.length === 0)"
          >
            Clear
          </button>
        </div>
      </div>
    </div>

    <div v-if="searchResult" class="result-section">
      <div v-if="searchResult.success" class="result success">
        <div class="result-header">
          <div>
            <h3>Search Results</h3>
            <p class="result-count">
              Found {{ allCodes.length }} code(s)
              <span v-if="totalPages > 1">
                (Page {{ currentPage }} of {{ totalPages }})
              </span>
            </p>
          </div>
          <button
            v-if="allCodes.length > 0"
            class="export-btn"
            @click="exportToCSV"
          >
            Export to CSV
          </button>
        </div>

        <div v-if="paginatedCodes.length > 0" class="table-wrapper">
          <table class="codes-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>SKU Name</th>
                <th>Tier</th>
                <th>Points</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="code in paginatedCodes" :key="code.id">
                <td class="code-cell">{{ code.code }}</td>
                <td>{{ code.skuName }}</td>
                <td>
                  <span class="tier-badge" :class="`tier-${code.tier}`">
                    Tier {{ code.tier }}
                  </span>
                </td>
                <td class="points-cell">{{ code.point }}</td>
                <td class="date-cell">{{ formatDate(code.createdAt) }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="totalPages > 1" class="pagination">
            <button
              class="page-btn"
              @click="prevPage"
              :disabled="currentPage === 1"
            >
              Previous
            </button>
            <span class="page-info">
              Page {{ currentPage }} of {{ totalPages }}
            </span>
            <button
              class="page-btn"
              @click="nextPage"
              :disabled="currentPage === totalPages"
            >
              Next
            </button>
          </div>
        </div>

        <div v-else class="no-results">
          <p>No codes found</p>
        </div>
      </div>

      <div v-else class="result error">
        <h3>Error</h3>
        <p>{{ searchResult.error }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.serial-list {
  max-width: 1200px;
  margin: 0 auto;
}

h2 {
  font-size: 2em;
  font-weight: 700;
  margin-bottom: 0.5rem;
  background: linear-gradient(45deg, #646cff, #42b883);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  opacity: 0.8;
  margin-bottom: 2rem;
}

.search-section {
  background: rgba(255, 255, 255, 0.05);
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  margin-bottom: 2rem;
}

.search-controls {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.search-input-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.search-input-wrapper label {
  font-weight: 600;
}

textarea {
  width: 100%;
  padding: 0.75rem;
  border-radius: 8px;
  border: 1px solid #646cff;
  background-color: #1a1a1a;
  color: rgba(255, 255, 255, 0.87);
  font-family: inherit;
  font-size: 0.95em;
  resize: vertical;
  line-height: 1.5;
}

.button-group {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.search-btn,
.all-btn,
.clear-btn,
.export-btn,
.page-btn {
  padding: 0.75em 1.5em;
  border-radius: 8px;
  border: 1px solid transparent;
  font-size: 1em;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.3s ease;
}

.search-btn {
  background: #646cff;
  color: white;
}

.search-btn:hover:not(:disabled) {
  background: #535bf2;
}

.all-btn {
  background: #42b883;
  color: white;
}

.all-btn:hover:not(:disabled) {
  background: #33a372;
}

.clear-btn {
  background: rgba(255, 255, 255, 0.1);
}

.clear-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.result-section {
  background: rgba(255, 255, 255, 0.05);
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.result.success {
  border-color: #42b883;
}

.result.error {
  border-color: #ff4444;
  background: rgba(255, 68, 68, 0.1);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.result-header h3 {
  font-size: 1.3em;
  margin-bottom: 0.5rem;
}

.result-count {
  opacity: 0.8;
}

.export-btn {
  background: #646cff;
  color: white;
  white-space: nowrap;
}

.export-btn:hover {
  background: #535bf2;
}

.table-wrapper {
  overflow-x: auto;
}

.codes-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1rem;
}

.codes-table th,
.codes-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.codes-table th {
  font-weight: 600;
  background: rgba(255, 255, 255, 0.05);
  position: sticky;
  top: 0;
  z-index: 1;
}

.codes-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.05);
}

.code-cell {
  font-family: monospace;
  font-weight: 600;
  color: #646cff;
}

.tier-badge {
  display: inline-block;
  padding: 0.25em 0.75em;
  border-radius: 12px;
  font-size: 0.85em;
  font-weight: 600;
}

.tier-badge.tier-1 {
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
}

.tier-badge.tier-2 {
  background: rgba(192, 192, 192, 0.2);
  color: #c0c0c0;
}

.tier-badge.tier-3 {
  background: rgba(205, 127, 50, 0.2);
  color: #cd7f32;
}

.points-cell {
  font-weight: 600;
  color: #42b883;
}

.date-cell {
  font-size: 0.9em;
  opacity: 0.8;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

.page-info {
  font-weight: 600;
}

.page-btn {
  background: rgba(255, 255, 255, 0.1);
}

.page-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.no-results {
  text-align: center;
  padding: 3rem;
  opacity: 0.7;
}

@media (prefers-color-scheme: light) {
  .search-section,
  .result-section {
    background: rgba(0, 0, 0, 0.03);
    border-color: rgba(0, 0, 0, 0.1);
  }

  textarea {
    background-color: #f9f9f9;
    color: #213547;
  }

  .codes-table th {
    background: rgba(0, 0, 0, 0.05);
  }

  .codes-table tbody tr:hover {
    background: rgba(0, 0, 0, 0.03);
  }

  .codes-table th,
  .codes-table td {
    border-bottom-color: rgba(0, 0, 0, 0.1);
  }
}

@media (max-width: 768px) {
  .codes-table {
    font-size: 0.9em;
  }

  .codes-table th,
  .codes-table td {
    padding: 0.5rem;
  }

  .date-cell {
    display: none;
  }
}
</style>
