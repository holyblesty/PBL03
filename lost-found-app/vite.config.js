import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const SKALA_FONT = 1.2 // 1.2 = 20% lebih besar

const perbesarFont = {
  postcssPlugin: 'perbesar-font',
  Once(root) {
    root.walkDecls('font-size', (decl) => {
      decl.value = decl.value.replace(/(\d*\.?\d+)(px|rem)/g, (_, angka, satuan) =>
        `${Number((angka * SKALA_FONT).toFixed(3))}${satuan}`)
    })
  },
}

export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [perbesarFont] } },
})