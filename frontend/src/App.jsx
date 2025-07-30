import AppRoutes from './routes/index.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';

function App() {
  return (
    <AuthProvider>
      <div className="App w-full">
        <AppRoutes />
      </div>
    </AuthProvider>
  );
}

export default App;