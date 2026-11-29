import { renderMainNavBar } from './navbar.js'

export function renderMainLayout(content) {
    return `
        <div class="app-layout">
            <main class="app-content">
                ${content}
            </main>
            ${renderMainNavBar()}
        </div>
    `
}
