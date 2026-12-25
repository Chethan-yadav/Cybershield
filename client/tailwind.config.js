export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cyber: {
          bg: '#050914',
          surface: '#0b1224',
          cyan: '#00e5ff',
          blue: '#3b82f6',
          purple: '#8b5cf6',
        },
      },
      boxShadow: {
        glow: '0 0 28px rgba(0,229,255,0.16)',
        'glow-purple': '0 0 28px rgba(139,92,246,0.18)',
      },
    },
  },
  plugins: [],
};