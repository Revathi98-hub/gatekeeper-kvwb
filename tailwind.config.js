/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0B1320',
          900: '#101B2D',
          800: '#17263E',
          700: '#1F3352',
          600: '#2A436B',
        },
        workspace: '#F5F7FA',
        accent: {
          cyan: '#06B6D4',
          blue: '#0284C7',
        },
        status: {
          approved: '#16A34A',
          warning: '#D97706',
          danger: '#DC2626',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(16, 27, 45, 0.05), 0 1px 3px 0 rgba(16, 27, 45, 0.04)',
        elevated: '0 8px 24px -4px rgba(16, 27, 45, 0.12), 0 2px 6px -1px rgba(16, 27, 45, 0.06)',
      },
    },
  },
  plugins: [],
};
