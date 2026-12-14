
import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import UserDashboard from './halaman/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';

import './App.css';
import './Landing.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Halaman utama - Landing Page */}
          <Route
            path="/"
            element={
              <main className="main-content">
                <LandingPage />
              </main>
            }
          />

          {/* Halaman Login */}
          <Route
            path="/login"
            element={
              <main className="main-content">
                <Login />
              </main>
            }
          />

          {/* Dashboard Civitas */}
          <Route
            path="/user-dashboard"
            element={<UserDashboard />}
          />
          {/* Dashboard Pamdal */}
          <Route
            path="/dashboard"
            element={<AdminDashboard />}
          />
          {/* Jika alamat tidak ditemukan */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
