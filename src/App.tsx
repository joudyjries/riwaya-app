import { RouterProvider } from 'react-router'

import { ErrorBoundary } from './app/ErrorBoundary'
import { AppProviders } from './app/providers'
import { appRouter } from './routes/app-router'

function App() {
  return (
    <AppProviders>
      <ErrorBoundary>
        <RouterProvider router={appRouter} />
      </ErrorBoundary>
    </AppProviders>
  )
}

export default App
