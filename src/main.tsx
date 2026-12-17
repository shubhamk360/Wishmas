import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app/App'
import { Provider } from './services/Board'
import '@fontsource-variable/fredoka'
import '@fontsource/caveat/latin-700.css'
import './styles/main.css'
import './styles/pages.css'

const mode = import.meta.env.VITE_WISHMAS_ADAPTER ?? 'mock'
async function start() {
  if (!['aws', 'mock'].includes(mode)) throw Error('Invalid adapter')
  const adapter =
    mode === 'aws'
      ? await (await import('./services/aws')).cloud()
      : (await import('./services/mock')).mock
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <Provider adapter={adapter}>
          <App />
        </Provider>
      </BrowserRouter>
    </StrictMode>,
  )
}
void start().catch(() => {
  document.getElementById('root')!.textContent =
    'Wishmas configuration unavailable. Check the adapter and Amplify outputs.'
})
