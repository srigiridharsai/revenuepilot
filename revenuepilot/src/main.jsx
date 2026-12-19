import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { initBotId } from 'botid/client/core';

initBotId({
  path: '/api/leads',
  method: 'POST',
}, {
  path: '/api/leads/*',
  method: 'PATCH',
}, {
  path: '/api/leads/*',
  method: 'DELETE',
}, {
  path: '/api/tasks',
  method: 'POST',
}, {
  path: '/api/tasks/*',
  method: 'PATCH',
}, {
  path: '/api/tasks/*',
  method: 'DELETE',
});

createRoot(document.getElementById('root')).render(React.StrictMode ? ... : ...);
