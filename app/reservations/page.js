'use client';

import {useEffect, useState} from 'react';
import api from '../../services/api';
import {Alert, Button, Card, Col, Row, Spinner} from 'react-bootstrap';

const fallbackImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=70';

function formatDisplayDate(value) {
  if (!value) return '-';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export default function ReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const res = await api.get('/reservations');
      setReservations(res.data);
    } catch {
      setError('Could not load reservations. Make sure json-server is running on port 3001.');
    } finally {
      setLoading(false);
    }
  };

  const remove = async id => {
    try {
      setError('');
      setDeletingId(id);
      await api.delete(`/reservations/${id}`);
      setReservations(current => current.filter(item => item.id !== id));
    } catch {
      setError('Reservation could not be deleted. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-panel">
        <Spinner animation="border" role="status" />
        <span>Loading reservations...</span>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4">My Reservations</h2>
      {error && <Alert variant="danger">{error}</Alert>}
      {reservations.length === 0 ? (
        <Alert variant="info">There are no reservations yet.</Alert>
      ) : (
        <Row>
          {reservations.map(reservation => (
            <Col lg={4} md={6} className="mb-4" key={reservation.id}>
              <Card className="reservation-card">
                <Card.Body>
                  <img
                    alt={reservation.hotel.name}
                    className="reservation-image"
                    src={reservation.hotel.image || fallbackImage}
                  />
                  <div className="reservation-title-box">{reservation.hotel.name}</div>
                  <div className="reservation-title-box">
                    {reservation.guestData.firstName} {reservation.guestData.lastName}
                  </div>
                  <div className="reservation-details">
                    <div><span>Room Count</span><strong>: {reservation.reservationData.roomCount}</strong></div>
                    <div><span>Guest Count</span><strong>: {reservation.reservationData.guestCount}</strong></div>
                    <div><span>Room Type</span><strong>: {reservation.reservationData.roomType}</strong></div>
                    <div><span>Check In Date</span><strong>: {formatDisplayDate(reservation.reservationData.checkInDate)}</strong></div>
                    <div><span>Check Out Date</span><strong>: {formatDisplayDate(reservation.reservationData.checkOutDate)}</strong></div>
                  </div>
                  <Button
                    aria-label={`Delete reservation for ${reservation.hotel.name}`}
                    className="reservation-delete"
                    disabled={deletingId === reservation.id}
                    variant="danger"
                    onClick={() => remove(reservation.id)}
                  >
                    {deletingId === reservation.id ? '...' : 'x'}
                  </Button>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
