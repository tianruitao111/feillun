import type { Config } from 'tailwindcss'

// SaaS 商业版品牌色系
// 主色：珊瑚橙（活力 + 暖意，跟内部冷色系区分）
// 辅色：莫兰迪绿（DNA 飞轮的「沉淀感」）
// 中性：暖灰，对比内部冷灰
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: {
          50: '#fff5f1',
          100: '#ffe8df',
          200: '#ffd0bf',
          300: '#ffb198',
          400: '#ff8a66',
          500: '#ff6a3d', // 主色
          600: '#ed4f1f',
          700: '#c43d12',
          800: '#9d3215',
          900: '#7d2b16',
        },
        morandi: {
          50: '#f3f6f3',
          100: '#e2ebe2',
          200: '#c5d6c4',
          300: '#9fb9a0',
          400: '#789a7c',
          500: '#5b7e60',
          600: '#46644b',
          700: '#39503e',
          800: '#304134',
          900: '#28362c',
        },
        warm: {
          50: '#fdfaf7',
          100: '#f8f1e9',
          200: '#ede0d0',
          300: '#dcc7ad',
          400: '#c6a983',
          500: '#b48d63',
          600: '#a07550',
          700: '#825e43',
          800: '#6b4e3a',
          900: '#594232',
        },
        ink: {
          50: '#f5f5f4',
          100: '#e7e5e4',
          200: '#d6d3d1',
          300: '#a8a29e',
          400: '#78716c',
          500: '#57534e',
          600: '#44403c',
          700: '#292524',
          800: '#1c1917',
          900: '#0a0908',
        },
      },
      fontFamily: {
        sans: [
          'PingFang SC',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        warm: '0 4px 16px rgba(255, 106, 61, 0.12)',
        deep: '0 8px 32px rgba(28, 25, 23, 0.08)',
      },
      backgroundImage: {
        'coral-gradient': 'linear-gradient(135deg, #ff8a66 0%, #ff6a3d 100%)',
        'morandi-gradient': 'linear-gradient(135deg, #9fb9a0 0%, #5b7e60 100%)',
        'soft-warm': 'linear-gradient(180deg, #fdfaf7 0%, #f8f1e9 100%)',
      },
    },
  },
  plugins: [],
} satisfies Config
