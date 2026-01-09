import './App.css'
import Router from './components/Router/Router'
import { LanguageProvider } from './context/LanguageContext'
function App() {

  return (
    <LanguageProvider>
      <Router />
    </LanguageProvider>
  )
}

export default App
