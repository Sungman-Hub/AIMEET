// if (process.env.NODE_ENV === "production") {
//   console.log = function () {};
//   console.debug = function () {};
//   console.info = function () {};
//   console.warn = function () {};
//   console.error = function () {};
// }

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'

createRoot(document.getElementById('root')).render(
  // <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  // </StrictMode>,
)
