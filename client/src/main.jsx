import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/outfit';
import './i18n';
import { initTheme } from './theme/themeEngine.js';
import App from './App.jsx';
import './styles/global.css';

// Antes del primer render: gris en la intro, o el color de la sección si se entra directo
initTheme(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);