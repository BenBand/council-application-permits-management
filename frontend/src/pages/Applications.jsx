import React, { useEffect, useState } from 'react';
import { Table, Button, Badge, Form, Alert } from 'react-bootstrap';
import { useApi } from '../hooks/useApi';
import { useNotifications } from '../hooks/useNotifications';

const Applications = () => {
  const { get, post } = useApi();
  const { addNotification } = useNotifications();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    referenceNumber: '',
    category: '',
    type: '',
    locationWard: '',
    locationTownship: '',
    locationStandNumber: '',
    description: '',
    size: '',
    purpose: '',
    status: 'submitted',
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const resp = await get('/applications');
        if (resp.data) setApplications(resp.data);
      } catch (err) {
        addNotification('Failed to load applications', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [get, addNotification]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await post('/applications', {
      referenceNumber: form.referenceNumber,
      category: form.category,
      type: form.type,
      locationWard: form.locationWard,
      locationTownship: form.locationTownship,
      locationStandNumber: form.locationStandNumber,
      description: form.description,
      size: form.size,
      purpose: form.purpose,
      status: form.status,
    });
    if (result.error) {
      addNotification(result.error, 'error');
    } else {
      addNotification('Application submitted successfully');
      setApplications(prev => [result.data, ...prev]);
      setForm({
        referenceNumber: '',
        category: '',
        type: '',
        locationWard: '',
        locationTownship: '',
        locationStandNumber: '',
        description: '',
        size: '',
        purpose: '',
        status: 'submitted',
      });
    }
  };

  return (
    <>
      <Form onSubmit={handleSubmit} className="mb-3">
      <Form.Group controlId="formCategory" row>
        <Form.Label>Category</Form.Label>
        <Form.Control
          name="category"
          type="text"
          value={form.category}
          onChange={handleChange}
          placeholder="e.g. Land Allocation"
        />
      </Form.Group>

      <Form.Group controlId="formType" row>
        <Form.Label>Type</Form.Label>
        <Form.Control
          name="type"
          type="text"
          value={form.type}
          onChange={handleChange}
          placeholder="e.g. Basic, Standard"
        />
      </Form.Group>

      <Form.Group controlId="formDescription" row>
        <Form.Label>Description</Form.Label>
        <Form.Control
          as="textarea"
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
          placeholder="Description of the application..."
        />
      </Form.Group>

      <Form.Group controlId="formStatus" row>
        <Form.Label>Status</Form.Label>
        <Form.Control
          as="select"
          name="status"
          value={form.status}
          onChange={handleChange}
        >
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="inspection">Inspection</option>
          <option value="decision_pending">Decision Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="expired">Expired</option>
        </Form.Control>
      </Form.Group>

      <Button type="submit" variant="primary" style={{ width: '100%' }}>
        Submit New Application
      </Button>
    </Form>

    {loading ? (
      <div className="text-center py-5">Loading applications...</div>
    ) : (
      <Table responsive>
        <thead>
          <tr>
            <th>Reference #</th>
            <th>Applicant</th>
            <th>Type</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app.id}>
              <td>{app.referenceNumber}</td>
              <td>{app.applicant?.fullName || 'N/A'}</td>
              <td>{app.type}</td>
              <td>
                <Badge
                  variant={
                    app.status === 'approved'
                      ? 'success'
                      : app.status === 'rejected'
                        ? 'danger'
                        : app.status === 'submitted'
                          ? 'secondary'
                          : 'warning'
                  }
                >
                  {app.status}
                </Badge>
              </td>
              <td>
                <Button variant="link" size="sm">
                  View
                </Button>{' '}
                <Button variant="link" size="sm" style={{ marginLeft: '4px' }}>
                  Edit
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    )}
    </>
  );
};

export default Applications;