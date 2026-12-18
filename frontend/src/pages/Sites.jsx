import React, { useEffect, useState } from 'react';
import { Table, Button, Badge } from 'react-bootstrap';
import { useApi } from '../hooks/useApi';

const Sites = () => {
  const { get } = useApi();
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const resp = await get('/sites');
        if (resp.data) setSites(resp.data);
      } catch (err) {
        alert('Failed to load sites');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [get]);

  return (
    <React.Fragment>
      <Button variant="primary" style={{ width: '100%' }}>
        Register New Site
      </Button>

      {loading ? (
        <div className="text-center py-5">Loading sites...</div>
      ) : (
        <Table responsive>
          <thead>
            <tr>
              <th>Site Name</th>
              <th>Type</th>
              <th>Location</th>
              <th>Permits</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sites.map((site) => (
              <tr key={site.id}>
                <td>{site.name}</td>
                <td>{site.type}</td>
                <td>{site.ward || 'N/A'}, {site.township || 'N/A'}</td>
                <td>{site.Permits ? site.Permits.length : 0} permits</td>
                <td>
                  <Button variant="link" size="sm">View</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </React.Fragment>
  );
};

export default Sites;