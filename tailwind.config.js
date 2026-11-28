import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            colors: {
                olive: {
                    50: '#f4f5f1',
                    100: '#e4e7dc',
                    200: '#c9d0bb',
                    300: '#a8b393',
                    400: '#889571',
                    500: '#6b7758',
                    600: '#4b533a',
                    700: '#3d4430',
                    800: '#323728',
                    900: '#2a2e23',
                    950: '#161911',
                },
                mustard: {
                    DEFAULT: '#f2b82e',
                    soft: '#f9b51e',
                    deep: '#d49a14',
                },
                mint: {
                    DEFAULT: '#a8e190',
                    soft: '#c4efb3',
                    deep: '#7bc45f',
                },
                earth: {
                    sand: '#ebe4d6',
                    clay: '#8b5a3c',
                    dusk: '#1c1712',
                    bark: '#2a221c',
                },
            },
            fontFamily: {
                display: [
                    '"Geometry Soft Pro"',
                    'Sora',
                    ...defaultTheme.fontFamily.sans,
                ],
                sans: ['"DM Sans"', ...defaultTheme.fontFamily.sans],
                brand: [
                    '"Geometry Soft Pro"',
                    ...defaultTheme.fontFamily.sans,
                ],
            },
            maxWidth: {
                /** Public site shell. Wide enough that large desktops do not look boxed. */
                site: '1920px',
            },
            boxShadow: {
                lift: '0 12px 40px -12px rgba(28, 23, 18, 0.28)',
                soft: '0 4px 24px -8px rgba(28, 23, 18, 0.12)',
            },
            backgroundImage: {
                'grain':
                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E\")",
            },
            animation: {
                'fade-up': 'fadeUp 0.7s ease-out both',
                'ken-burns': 'kenBurns 28s ease-out infinite alternate',
                'ken-burns-slide': 'kenBurnsSlide 9s ease-out both',
                'ken-burns-slide-alt': 'kenBurnsSlideAlt 9s ease-out both',
                'hero-progress': 'heroProgress 9s linear forwards',
                'hero-progress-y': 'heroProgressY 9s linear forwards',
                'hero-search-in': 'heroSearchIn 0.35s ease-out both',
                'search-cue': 'searchCue 2.4s ease-in-out infinite',
                'hero-place-in': 'heroPlaceIn 0.55s ease-out both',
                'hero-caption-in':
                    'heroCaptionIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
                marquee: 'marquee 28s linear infinite',
            },
            keyframes: {

                fadeUp: {
                    '0%': { opacity: '0', transform: 'translateY(24px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                kenBurns: {
                    '0%': { transform: 'scale(1)' },
                    '100%': { transform: 'scale(1.08)' },
                },
                kenBurnsSlide: {
                    '0%': { transform: 'scale(1) translate(0%, 0%)' },
                    '100%': { transform: 'scale(1.12) translate(-1.5%, -1%)' },
                },
                kenBurnsSlideAlt: {
                    '0%': { transform: 'scale(1.08) translate(-1%, 0.5%)' },
                    '100%': { transform: 'scale(1) translate(0.5%, -0.5%)' },
                },
                heroProgress: {
                    '0%': { transform: 'scaleX(0)' },
                    '100%': { transform: 'scaleX(1)' },
                },
                heroProgressY: {
                    '0%': { height: '0%' },
                    '100%': { height: '100%' },
                },
                heroSearchIn: {
                    '0%': { opacity: '0', transform: 'translateY(-14px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                searchCue: {
                    '0%, 100%': { opacity: '0.82', transform: 'scale(1)' },
                    '50%': { opacity: '1', transform: 'scale(1.08)' },
                },
                heroPlaceIn: {
                    '0%': { opacity: '0', transform: 'translateY(45%)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                heroCaptionIn: {
                    '0%': { opacity: '0', transform: 'translateY(0.85rem)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                marquee: {
                    '0%': { transform: 'translateX(0)' },
                    '100%': { transform: 'translateX(-50%)' },
                },
            },
        },
    },

    plugins: [forms],
};
