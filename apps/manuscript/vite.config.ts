import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/@tiptap/') || id.includes('/prosemirror-')) return 'editor-engine';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react-vendor';
          if (id.includes('/lucide-react/')) return 'icons';
          if (id.includes('/dexie/')) return 'storage';
          if (id.includes('/mammoth/') || id.includes('/jszip/')) return 'document-import';
        },
      },
    },
  },
});
