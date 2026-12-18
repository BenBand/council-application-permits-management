import { useState, useEffect, useCallback } from 'react';

export const useAuth = (navigate) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        navigate('/');
      } catch {
        localStorage.removeItem('user');
        navigate('/login');
      }
    } else {
      navigate('/login');
    }
    setLoading(false);
  }, [navigate]);

  const login = async (e, email, password) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
        showToast('Logged in successfully');
        navigate('/');
      } else {
        showToast(data.error || 'Login failed', 'error');
      }
    } catch (error) {
      showToast('Login failed. Please try again.', 'error');
    }
  };

  const register = async (e, name, email, password, role) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
        showToast('Registered successfully. Please login.');
        navigate('/login');
      } else {
        showToast(data.error || 'Registration failed', 'error');
      }
    } catch (error) {
      showToast('Registration failed. Please try again.', 'error');
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
    showToast('Logged out successfully');
    navigate('/login');
  };

  return { user, setUser, loading, showToast, toast, login, register, logout };
};
