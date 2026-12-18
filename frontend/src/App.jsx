import React, { useState, useEffect, useRef, useParams } from 'react';
import { Container, Row, Col, NavLink } from 'react-bootstrap';
import './index.css';
import { useAuth } from './hooks/useAuth';
import { useNotifications } from './hooks/useNotifications';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import Sites from './pages/Sites';
import Permits from './pages/Permits';
import Login from './pages/Login';
import Register from './pages/Register';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';

const App = () => {
  const navigate = useNavigate();
  const { user, setUser, loading, showToast } = useAuth(navigate);
  const { notifications, setNotifications } = useNotifications(showToast);

  if (loading) {
    return <div className="min-vh-100 d-flex align-items-center justify-content-center">Loading...</div>;
  }

  const requireAuth = (element) => (user ? element : <Navigate to="/login" replace />);

  return (
    <Router>
      <Container fluid={true}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={requireAuth(<Dashboard />)} />
          <Route path="/applications" element={requireAuth(<Applications />)} />
          <Route path="/sites" element={requireAuth(<Sites />)} />
          <Route path="/permits" element={requireAuth(<Permits />)} />
        </Routes>
      </Container>
    </Router>
  );
};

export default App;