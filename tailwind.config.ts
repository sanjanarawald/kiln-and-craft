import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        kiln: {
          DEFAULT: '#822914',
          hover: '#6B2110',
          soft: '#9E3E26',
          tint: '#F5E3DC',
        },
        sage: {
          DEFAULT: '#31573B',
          soft: '#4B7455',
          tint: '#E7EFE8',
        },
        blush: {
          DEFAULT: '#FDF3EF',
          deep: '#F8EAE4',
          border: '#EEDBD3',
          line: '#E6D2C9',
        },
        ink: {
          DEFAULT: '#2B221E',
          body: '#5E534E',
          muted: '#857770',
          subtle: '#A3948D',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(43, 34, 30, 0.03), 0 4px 16px rgba(130, 41, 20, 0.03)',
        'card-hover': '0 4px 18px rgba(43, 34, 30, 0.07)',
      },
    },
  },
  plugins: [],
};

export default config;
