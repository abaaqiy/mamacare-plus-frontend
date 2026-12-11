import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // <-- ADD THIS IMPORT
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>  {/* <-- WRAP APP IN THIS */}
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)