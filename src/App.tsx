import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from './components/common';
import { AuthProvider, LayoutProvider, ToastProvider } from './contexts';
import { AppRouter } from './routes';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LayoutProvider>
          <ToastProvider>
            <AppRouter />
            <ToastContainer />
          </ToastProvider>
        </LayoutProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
