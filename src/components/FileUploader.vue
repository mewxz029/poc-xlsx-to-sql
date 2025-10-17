<script setup lang="ts">
import { ref, computed } from 'vue'

interface UploadResult {
  success: boolean
  inserted?: number
  duplicates?: number
  errors?: number
  details?: {
    duplicateCodes?: string[]
    duplicateCodesTotal?: number
    errorMessages?: string[]
  }
  error?: string
}

interface Stats {
  total: number
  bySku: Array<{ skuName: string; _count: number }>
  byTier: Array<{ tier: number; _count: number }>
}

const files = ref<File[]>([])
const skuName = ref('')
const tier = ref<1 | 2 | 3>(1)
const isDragging = ref(false)
const isUploading = ref(false)
const uploadProgress = ref('')
const uploadResult = ref<UploadResult | null>(null)
const stats = ref<Stats | null>(null)

const points = computed(() => {
  const pointsMap: Record<1 | 2 | 3, number> = {
    1: 150,
    2: 100,
    3: 50
  }
  return pointsMap[tier.value]
})

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = true
}

const handleDragLeave = () => {
  isDragging.value = false
}

const handleDrop = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = false

  const droppedFiles = Array.from(e.dataTransfer?.files || [])
  const excelFiles = droppedFiles.filter(file =>
    file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
  )

  files.value = [...files.value, ...excelFiles]
}

const handleFileInput = (e: Event) => {
  const target = e.target as HTMLInputElement
  const selectedFiles = Array.from(target.files || [])
  files.value = [...files.value, ...selectedFiles]
}

const removeFile = (index: number) => {
  files.value.splice(index, 1)
}

const handleUpload = async () => {
  if (files.value.length === 0 || !skuName.value.trim()) {
    alert('Please provide SKU name and at least one Excel file')
    return
  }

  isUploading.value = true
  uploadResult.value = null
  uploadProgress.value = 'Preparing files...'

  try {
    const formData = new FormData()

    files.value.forEach(file => {
      formData.append('files', file)
    })
    formData.append('skuName', skuName.value.trim())
    formData.append('tier', tier.value.toString())

    uploadProgress.value = `Uploading ${files.value.length} file(s)...`

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    const response = await fetch(`${apiUrl}/upload`, {
      method: 'POST',
      body: formData
    })

    uploadProgress.value = 'Processing response...'

    const result = await response.json()
    uploadResult.value = result

    if (result.success) {
      uploadProgress.value = 'Upload complete!'

      // Clear form on success
      files.value = []
      skuName.value = ''
      tier.value = 1

      // Fetch updated stats
      await fetchStats()
    } else {
      uploadProgress.value = ''
    }
  } catch (error: any) {
    uploadResult.value = {
      success: false,
      error: error.message
    }
    uploadProgress.value = ''
  } finally {
    isUploading.value = false
    setTimeout(() => {
      uploadProgress.value = ''
    }, 2000)
  }
}

const fetchStats = async () => {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    const response = await fetch(`${apiUrl}/stats`)
    const result = await response.json()
    if (result.success) {
      stats.value = result
    }
  } catch (error) {
    console.error('Failed to fetch stats:', error)
  }
}

// Fetch stats on mount
fetchStats()
</script>

<template>
  <div class="uploader">
    <div class="form-section">
      <div class="form-group">
        <label for="skuName">SKU Name</label>
        <input
          id="skuName"
          v-model="skuName"
          type="text"
          placeholder="Enter SKU name for this batch"
          :disabled="isUploading"
        />
      </div>

      <div class="form-group">
        <label for="tier">Product Tier</label>
        <select id="tier" v-model.number="tier" :disabled="isUploading">
          <option :value="1">Tier 1 (150 points)</option>
          <option :value="2">Tier 2 (100 points)</option>
          <option :value="3">Tier 3 (50 points)</option>
        </select>
        <p class="tier-info">Selected tier: {{ tier }} → {{ points }} points</p>
      </div>

      <div class="form-group">
        <label>Excel Files</label>
        <div
          class="drop-zone"
          :class="{ dragging: isDragging, 'has-files': files.length > 0 }"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
        >
          <div v-if="files.length === 0" class="drop-zone-content">
            <div class="drop-icon">📁</div>
            <p class="drop-text">Drag & drop Excel files here</p>
            <p class="drop-subtext">or</p>
            <label class="file-input-label">
              <input
                type="file"
                accept=".xlsx,.xls"
                multiple
                @change="handleFileInput"
                :disabled="isUploading"
              />
              Browse Files
            </label>
          </div>

          <div v-else class="files-list">
            <div v-for="(file, index) in files" :key="index" class="file-item">
              <span class="file-icon">📄</span>
              <span class="file-name">{{ file.name }}</span>
              <button
                class="remove-btn"
                @click="removeFile(index)"
                :disabled="isUploading"
              >
                ✕
              </button>
            </div>
            <label class="add-more-label">
              <input
                type="file"
                accept=".xlsx,.xls"
                multiple
                @change="handleFileInput"
                :disabled="isUploading"
              />
              + Add more files
            </label>
          </div>
        </div>
      </div>

      <button
        class="upload-btn"
        @click="handleUpload"
        :disabled="isUploading || files.length === 0 || !skuName.trim()"
      >
        {{ isUploading ? 'Uploading...' : 'Import to Database' }}
      </button>

      <div v-if="uploadProgress" class="progress-message">
        <div class="spinner"></div>
        <span>{{ uploadProgress }}</span>
      </div>
    </div>

    <div v-if="uploadResult" class="result-section">
      <div v-if="uploadResult.success" class="result success">
        <h3>✓ Upload Successful</h3>
        <p>Inserted: {{ uploadResult.inserted }} codes</p>
        <p v-if="uploadResult.duplicates">
          Duplicates skipped: {{ uploadResult.duplicates }}
          <span v-if="uploadResult.details?.duplicateCodesTotal && uploadResult.details.duplicateCodesTotal > 100">
            (showing first 100)
          </span>
        </p>
        <p v-if="uploadResult.errors">Errors: {{ uploadResult.errors }}</p>
      </div>
      <div v-else class="result error">
        <h3>✗ Upload Failed</h3>
        <p>{{ uploadResult.error }}</p>
      </div>
    </div>

    <div v-if="stats" class="stats-section">
      <h3>Database Statistics</h3>
      <p class="stats-total">Total codes: {{ stats.total }}</p>

      <div v-if="stats.bySku.length > 0" class="stats-group">
        <h4>By SKU</h4>
        <ul>
          <li v-for="item in stats.bySku" :key="item.skuName">
            {{ item.skuName }}: {{ item._count }}
          </li>
        </ul>
      </div>

      <div v-if="stats.byTier.length > 0" class="stats-group">
        <h4>By Tier</h4>
        <ul>
          <li v-for="item in stats.byTier" :key="item.tier">
            Tier {{ item.tier }}: {{ item._count }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.uploader {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.form-section {
  background: rgba(255, 255, 255, 0.05);
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.form-group input[type="text"],
.form-group select {
  width: 100%;
}

.tier-info {
  margin-top: 0.5rem;
  font-size: 0.9em;
  opacity: 0.8;
}

.drop-zone {
  border: 2px dashed #646cff;
  border-radius: 12px;
  padding: 2rem;
  text-align: center;
  transition: all 0.3s ease;
  background: rgba(100, 108, 255, 0.05);
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.drop-zone.dragging {
  border-color: #42b883;
  background: rgba(66, 184, 131, 0.1);
  transform: scale(1.02);
}

.drop-zone-content {
  width: 100%;
}

.drop-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.drop-text {
  font-size: 1.2em;
  margin-bottom: 0.5rem;
}

.drop-subtext {
  opacity: 0.7;
  margin-bottom: 1rem;
}

.file-input-label,
.add-more-label {
  display: inline-block;
  padding: 0.6em 1.2em;
  background: #646cff;
  color: white;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.file-input-label:hover,
.add-more-label:hover {
  background: #535bf2;
}

.file-input-label input,
.add-more-label input {
  display: none;
}

.files-list {
  width: 100%;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  margin-bottom: 0.5rem;
}

.file-icon {
  font-size: 1.5rem;
}

.file-name {
  flex: 1;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remove-btn {
  padding: 0.25rem 0.5rem;
  background: rgba(255, 0, 0, 0.2);
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.remove-btn:hover:not(:disabled) {
  background: rgba(255, 0, 0, 0.4);
}

.add-more-label {
  margin-top: 1rem;
  background: rgba(100, 108, 255, 0.2);
}

.upload-btn {
  width: 100%;
  padding: 1rem;
  font-size: 1.1em;
  font-weight: 600;
  background: #42b883;
  color: white;
  border: none;
  transition: background 0.3s ease;
}

.upload-btn:hover:not(:disabled) {
  background: #33a372;
}

.progress-message {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 1rem;
  background: rgba(100, 108, 255, 0.1);
  border-radius: 8px;
  font-weight: 500;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 3px solid rgba(100, 108, 255, 0.3);
  border-top-color: #646cff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.result-section {
  padding: 1.5rem;
  border-radius: 12px;
  border: 1px solid;
}

.result.success {
  border-color: #42b883;
  background: rgba(66, 184, 131, 0.1);
}

.result.error {
  border-color: #ff4444;
  background: rgba(255, 68, 68, 0.1);
}

.result h3 {
  margin-bottom: 1rem;
  font-size: 1.3em;
}

.result p {
  margin-bottom: 0.5rem;
}

.stats-section {
  background: rgba(255, 255, 255, 0.05);
  padding: 1.5rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.stats-section h3 {
  margin-bottom: 1rem;
  font-size: 1.3em;
}

.stats-total {
  font-size: 1.2em;
  font-weight: 600;
  margin-bottom: 1rem;
}

.stats-group {
  margin-top: 1rem;
}

.stats-group h4 {
  margin-bottom: 0.5rem;
  opacity: 0.8;
}

.stats-group ul {
  list-style: none;
  padding-left: 1rem;
}

.stats-group li {
  margin-bottom: 0.25rem;
}

@media (prefers-color-scheme: light) {
  .form-section,
  .stats-section {
    background: rgba(0, 0, 0, 0.03);
    border-color: rgba(0, 0, 0, 0.1);
  }

  .drop-zone {
    background: rgba(100, 108, 255, 0.05);
  }

  .file-item {
    background: rgba(0, 0, 0, 0.05);
  }
}
</style>
