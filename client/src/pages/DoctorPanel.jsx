import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const DoctorPanel = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPanelData = async () => {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/doctors`),
          fetch(`${API_URL}/api/v1/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const docData = await docRes.json();
        const apptData = await apptRes.json();

        if (!docRes.ok || !apptRes.ok) {
          setError(apptData.message || docData.message || 'Failed to load doctor panel data.');
          return;
        }

        setDoctors(docData.doctors || []);
        setAppointments(apptData.appointments || []);
      } catch {
        setError('Unable to load doctor panel. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadPanelData();
  }, [token, logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update doctor availability.');
        return;
      }
      setDoctors((prev) =>
        prev.map((doc) => (doc._id === data.doctor._id ? data.doctor : doc))
      );
    } catch {
      setError('Network error while updating availability.');
    }
  };

  const handleAdvanceStatus = async (appointmentId, nextStatus) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update appointment status.');
        return;
      }
      setAppointments((prev) =>
        prev.map((appt) => (appt._id === data.appointment._id ? data.appointment : appt))
      );
    } catch {
      setError('Network error while updating status.');
    }
  };

  const formatDate = (dateValue) => {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '—';
    return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Panel</h1>
          <p className="page-subtitle">Manage doctor availability and advance patient visit status</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading doctor tools…</div>
      ) : (
        <>
          <section className="section-block">
            <h2 className="section-title">Doctors Availability</h2>
            <div className="cards-grid">
              {doctors.map((doc) => (
                <div key={doc._id} className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="doctor-name">{doc.name}</h3>
                      <span className="appt-no">{doc.specialization} — ₹{doc.consultationFee}</span>
                    </div>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: doc.isAvailable ? '#16a34a' : '#6b7280' }}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      Toggle Availability
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="section-block">
            <h2 className="section-title">Clinic Appointments</h2>
            <div className="card table-wrapper">
              {appointments.length === 0 ? (
                <p className="empty-state">No appointments found.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appt No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date</th>
                      <th>Slot</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const next = NEXT_STATUS[appt.status];
                      return (
                        <tr key={appt._id}>
                          <td>{appt.appointmentNo}</td>
                          <td>{appt.patientId?.name || 'Patient'}</td>
                          <td>{appt.doctorId?.name || 'Doctor'}</td>
                          <td>{formatDate(appt.date)}</td>
                          <td>{appt.timeSlot}</td>
                          <td>{appt.visitType}</td>
                          <td>{appt.status}</td>
                          <td>
                            {next ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(appt._id, next)}
                              >
                                Mark {next}
                              </button>
                            ) : (
                              <span style={{ color: '#64748b', fontSize: '0.85rem' }}>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default DoctorPanel;

