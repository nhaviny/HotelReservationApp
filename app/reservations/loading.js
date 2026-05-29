import {Spinner} from 'react-bootstrap';

export default function Loading() {
  return (
    <div className="loading-panel">
      <Spinner animation="border" role="status" />
      <span>Loading reservations...</span>
    </div>
  );
}
