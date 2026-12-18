import React, { useEffect, useState } from 'react';
import { Table, Button, Badge } from 'react-bootstrap';
import { useApi } from '../hooks/useApi';
import { useNotifications } from '../hooks/useNotifications';

const Permits = () => {
  const { get, patch } = useApi();
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addNotification } = useNotifications();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const resp = await get('/permits');
        if (resp.data) setPermits(resp.data);
      } catch (err) {
        alert('Failed to load permits');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [get]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await patch(`/permits/${id}/status`, { status: newStatus });
      addNotification('Permit status updated', 'success');
      setPermits(prev =>
        prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p))
      );
    } catch (err) {
      addNotification('Failed to update permit status', 'error');
    }
  };

  return (
    <React.Fragment>
      <Button variant="primary" style={{ width: '100%' }}>
        Issue New Permit
      </Button>

      {loading ? (
        <div className="text-center py-5">Loading permits...</div>
      ) : (
        <Table responsive>
          <thead>
            <tr>
              <th>Permit #</th>
              <th>Site</th>
              <th>Applicant</th>
              <th>Expires</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {permits.map((p) => (
              <tr key={p.id}>
                <td>{p.permitNumber}</td>
                <td>{p.site?.name || 'N/A'}</td>
                <td>{p.applicant?.fullName || 'N/A'}</td>
                <td>{p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : 'N/A'}</td>
                <td>
                  <Badge
                    variant={
                      p.status === 'active' ? 'success' :
                      p.status === 'expired' ? 'danger' :
                      p.status === 'suspended' ? 'warning' : 'secondary'
                    }
                  >
                    {p.status}
                  </Badge>
                </td>
                <td>
                  <Button variant="link" size="sm" onClick={() => handleStatusChange(p.id, 'active')}>
                    Activate
                  </Button>{' '}
                  <Button variant="link" size="sm" style={{ marginLeft: '4px' }} onClick={() => handleStatusChange(p.id, 'expired')}>
                    Expire
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </React.Fragment>
  );
};

export default Permits;