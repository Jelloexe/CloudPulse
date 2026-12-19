/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0f19',
        surface: '#111827',
        panel: '#0f1623',
        line: '#1f2a3d',
        accent: { DEFAULT: '#3b82f6', cyan: '#22d3ee' },
        ok: '#22c55e',
        warn: '#f59e0b',
        crit: '#ef4444',
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'], mono: ['JetBrains Mono', 'ui-monospace', 'Consolas', 'monospace'] },
    },
  },
  plugins: [],
}
