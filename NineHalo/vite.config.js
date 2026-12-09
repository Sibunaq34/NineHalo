import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
    plugins: [
        VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'script-defer',

            manifest: {
                name: 'NineHalo',
                short_name: 'NineHalo',
                description: 'Aplicación web progresiva NineHalo',
                theme_color: '#12375C',
                background_color: '#eac48c',
                display: 'standalone',
                start_url: '/',
                scope: '/',
                lang: 'es',
                icons: [
                    {
                        src: '/icons/icon-192.png?v=2',
                        sizes: '192x192',
                        type: 'image/png',
                    },
                    {
                        src: '/icons/icon-512.png?v=2',
                        sizes: '512x512',
                        type: 'image/png',
                    },
                ],
            },

            workbox: {
                importScripts: ['/support-push.js'],
                globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],

                runtimeCaching: [
                    {
                        urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
                        handler: 'NetworkOnly',
                    },
                ],

                navigateFallback: '/index.html',
            },
        }),
    ],
})
