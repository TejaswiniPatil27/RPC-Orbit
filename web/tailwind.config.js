/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rpc: {
          navy: '#0B3B75',
          blue: '#1E6FD9',
          light: '#EFF6FF',
        },
      },
    },
  },
  plugins: [],
};
