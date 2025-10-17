import { createRouter, createWebHistory } from 'vue-router'
import FileUploader from '../components/FileUploader.vue'
import SerialCodeList from '../components/SerialCodeList.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'upload',
      component: FileUploader,
      meta: { title: 'Upload' }
    },
    {
      path: '/search',
      name: 'search',
      component: SerialCodeList,
      meta: { title: 'Search' }
    }
  ]
})

export default router
