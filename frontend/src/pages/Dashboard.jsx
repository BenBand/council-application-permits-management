import React, { useEffect, useState } from 'react';
import { Card, Col, Row, Badge } from 'react-bootstrap';
import { useApi } from '../hooks/useApi';
import { useNotifications } from '../hooks/useNotifications';

const Dashboard = () => {
  const { post, get } = useApi();
  const { addNotification } = useNotifications();
  const [applications, setApplications] = useState([]);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [appResp, permitResp] = await Promise.all([
          get('/applications'),
          get('/permits'),
        ]);

        if (appResp.data) setApplications(appResp.data);
        if (permitResp.data) setPermits(permitResp.data);
      } catch (err) {
        addNotification('Failed to load data', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [post, get, addNotification]);

  const handleSubmit = async (e, applicationData) => {
    e.preventDefault();
    const { loading: postLoading } = useApi();
    const result = await post('/applications', applicationData);
    if (result.error) {
      addNotification(result.error, 'error');
    } else {
      addNotification('Application submitted successfully');
      setApplications(prev => [result.data, ...prev]);
    }
  };

  return (
    <Row className="gy-4">
      <Col md={4} xs={12}>
        <Card>
          <Card.Body>
            <h5 className="card-title">Active Applications</h5>
            <Badge pill variant="primary">{applications.length}</Badge>
          </Card.Body>
        </Card>
      </Col>
      <Col md={4} xs={12}>
        <Card>
          <Card.Body>
            <h5 className="card-title">Issued Permits</h5>
            <Badge pill variant="primary">{permits.length}</Badge>
          </Card.Body>
        </Card>
      </Col>
      <Col md={4} xs={12}>
        <Card>
          <Card.Body>
            <h5 className="card-title">Revenue This Month</h5>
            <Badge pill variant="success">$45,200</Badge>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default Dashboard;