import { useState, useRef, useEffect } from 'react';

export const useNotifications = (showToast) => {
  const [notifications, setNotifications] = useState([]);
  const toastRef = useRef(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== toastRef.current?.id));
    }, 3000);
    return () => clearTimeout(timeout);
  }, [toastRef.current?.id]);

  const addNotification = (message, type = 'info') => {
    const id = Date.now();
    setNotifications([...notifications, { id, message, type }]);
    if (toastRef.current) {
      toastRef.current.classList.add('show');
      setTimeout(() => toastRef.current.classList.remove('show'), 3000);
    }
    return id;
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return { notifications, setNotifications, addNotification, removeNotification, toastRef };
};