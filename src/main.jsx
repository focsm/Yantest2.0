import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import DemoBanner from './components/DemoBanner.jsx';
import App from './App.jsx';
import { AuthProvider } from './hooks/useAuth.jsx';
import { ToastProvider } from './components/Toast.jsx';
import './styles/index.css';

// The hosted demo lives on a sub-path without server rewrites, so it uses hash routing.
const Router = import.meta.env.VITE_DEMO_BACKEND === 'browser' ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <ToastProvider>
        <AuthProvider>
          <DemoBanner />
          <App />
        </AuthProvider>
      </ToastProvider>
    </Router>
  </React.StrictMode>
);
