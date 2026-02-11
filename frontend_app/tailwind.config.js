/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "#0f0f12", // ultra dark grey/black
                surface: "#18181b",
                primary: "#3b82f6", // blue-500
                secondary: "#ec4899", // pink-500
                accent: "#8b5cf6", // violet-500
                text: "#e4e4e7", // zinc-200
                muted: "#a1a1aa", // zinc-400
                border: "#27272a", // zinc-800
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
            backdropBlur: {
                xs: '2px',
            }
        },
    },
    plugins: [],
}
