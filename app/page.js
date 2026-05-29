'use client';

import {useEffect, useMemo, useState} from 'react';
import api from '../services/api';
import {Alert, Badge, Button, Card, Carousel, Col, Form, InputGroup, ListGroup, Row, Spinner} from 'react-bootstrap';

const emptyReservation = {
  roomCount: 1,
  guestCount: 2,
  roomType: 'Standard',
  checkInDate: '',
  checkOutDate: ''
};

const emptyPayment = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  cardNumber: '',
  cardHolder: '',
  expiryDate: '',
  cvv: '',
  clarificationApproved: false,
  consentApproved: false,
  contractApproved: false
};

const fallbackImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=70';

function formatDisplayDate(value) {
  if (!value) return '-';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function formatBookingDate(value) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseBookingDate(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }

  return `${yearText}-${monthText}-${dayText}`;
}

function normalizeHotel(hotel) {
  const id = hotel.id || hotel.hotel_id;
  const name = hotel.name || hotel.hotel_name || hotel.hotel_translated_name || 'Hotel';
  const address = hotel.address || [hotel.address1 || hotel.addressline1, hotel.addressline2, hotel.city, hotel.stateProvinceCode || hotel.state, hotel.countryCode || hotel.country].filter(Boolean).join(', ');
  const description = hotel.description || hotel.shortUnitDescription || hotel.shortDescription || hotel.overview || hotel.locationDescription || 'Comfortable hotel stay with useful amenities.';
  const rawImage = hotel.image || hotel.photo1 || hotel.thumbNailUrl || '';
  const image = rawImage.startsWith('/thumbnails/')
    ? fallbackImage
    : rawImage || fallbackImage;
  const gallery = hotel.gallery?.length
    ? hotel.gallery
    : [hotel.photo1, hotel.photo2, hotel.photo3, hotel.photo4, hotel.photo5].filter(Boolean).concat(image).filter(Boolean);
  const price = Number(hotel.price || hotel.rates_from || hotel.lowRate || hotel.highRate || 0);
  const rating = hotel.rating || hotel.rating_average || hotel.tripAdvisorRating || hotel.hotelRating || hotel.confidenceRating || 'N/A';
  const stars = hotel.stars || hotel.star_rating || hotel.hotelRating || '';
  const searchableText = [
    name,
    hotel.title,
    hotel.city,
    hotel.country,
    hotel.continent_name,
    hotel.chain_name,
    hotel.brand_name,
    hotel.locationDescription,
    hotel.shortDescription,
    hotel.overview,
    description,
    address,
    hotel.stateProvinceCode || hotel.state,
    hotel.countryCode || hotel.countryisocode
  ].filter(Boolean).join(' ').toLowerCase();

  return {
    ...hotel,
    id,
    name,
    address,
    description,
    image,
    gallery,
    price,
    rating,
    stars,
    searchableText
  };
}

function filterHotels(hotels, term) {
  const keyword = term.trim().toLowerCase();
  if (!keyword) return [];

  const exactCityMatches = hotels.filter(hotel => String(hotel.city || '').toLowerCase() === keyword);
  if (exactCityMatches.length > 0) return exactCityMatches;

  return hotels.filter(hotel => {
    const name = String(hotel.name || '').toLowerCase();
    const description = String(hotel.description || '').toLowerCase();
    const address = String(hotel.address || '').toLowerCase();
    const country = String(hotel.country || hotel.countryCode || '').toLowerCase();
    return [name, description, address, country].some(value => value.includes(keyword));
  });
}

export default function HomePage() {
  const [deals, setDeals] = useState([]);
  const [popular, setPopular] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [showRooms, setShowRooms] = useState(false);
  const [reservation, setReservation] = useState(emptyReservation);
  const [payment, setPayment] = useState(emptyPayment);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    loadInitial();
  }, []);

  const sortedHotels = useMemo(
    () => hotels.map(normalizeHotel).sort((a, b) => a.name.localeCompare(b.name)),
    [hotels]
  );

  const loadInitial = async () => {
    try {
      setPageError('');
      setLoading(true);
      const [dealsRes, popRes, hotelsRes] = await Promise.all([
        api.get('/deals'),
        api.get('/popularSearches'),
        api.get('/hotels')
      ]);
      setDeals(dealsRes.data);
      setPopular(popRes.data);
      setHotels(hotelsRes.data);
    } catch {
      setPageError('Could not load hotel data. Make sure json-server is running on port 3001.');
    } finally {
      setLoading(false);
    }
  };

  const validateSearch = () => {
    const nextErrors = {};
    const today = new Date().toISOString().split('T')[0];

    if (!search.trim()) nextErrors.search = 'Search text is required.';
    const checkInDate = parseBookingDate(reservation.checkInDate);
    const checkOutDate = parseBookingDate(reservation.checkOutDate);

    if (!reservation.checkInDate) nextErrors.checkInDate = 'Check-in date is required.';
    else if (!checkInDate) nextErrors.checkInDate = 'Use DD/MM/YYYY.';
    else if (checkInDate < today) nextErrors.checkInDate = 'Check-in date must be today or in the future.';
    if (!reservation.checkOutDate) nextErrors.checkOutDate = 'Check-out date is required.';
    else if (!checkOutDate) nextErrors.checkOutDate = 'Use DD/MM/YYYY.';
    if (!reservation.guestCount || Number(reservation.guestCount) < 1) nextErrors.guestCount = 'Guest count is required.';
    if (!reservation.roomCount || Number(reservation.roomCount) < 1) nextErrors.roomCount = 'Room count is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;

  };

  const goHome = () => {
    setSelectedHotel(null);
    setShowRooms(false);
    setHasSearched(false);
    setResults([]);
    setSearch('');
    setErrors({});
  };

  const handleSearch = async (term = search, skipValidation = false) => {
    if (!skipValidation && !validateSearch()) return;

    setSearching(true);
    const filtered = filterHotels(sortedHotels, term);
    setResults(filtered);
    setHasSearched(true);
    setSelectedHotel(null);
    setShowRooms(false);
    setSearching(false);
  };

  const handlePopularSearch = city => {
    setSearch(city);
    setErrors({});
    handleSearch(city, true);
  };

  const handleDealClick = deal => {
    const term = deal.searchTerm || deal.city || deal.title || '';
    const filtered = filterHotels(sortedHotels, term);
    setSearch(term);
    setResults(filtered.length ? filtered : sortedHotels);
    setHasSearched(true);
    setSelectedHotel(null);
    setShowRooms(false);
    setErrors({});
  };

  const showPayment = () => {
    const nextErrors = {};
    if (!reservation.roomType) nextErrors.roomType = 'Room type is required.';
    if (!reservation.roomCount || Number(reservation.roomCount) < 1) nextErrors.roomCount = 'Room count is required.';
    if (!reservation.guestCount || Number(reservation.guestCount) < 1) nextErrors.guestCount = 'Guest count is required.';
    const checkInDate = parseBookingDate(reservation.checkInDate);
    const checkOutDate = parseBookingDate(reservation.checkOutDate);
    const todayDate = parseBookingDate(new Date().toLocaleDateString('en-GB'));


    if (!reservation.checkInDate) nextErrors.checkInDate = 'Check-in date is required.';
    else if (!checkInDate) nextErrors.checkInDate = 'Use DD/MM/YYYY.';
    else if (checkInDate < todayDate) nextErrors.checkInDate = 'Check-in date must be today or in the future.';
    if (!reservation.checkOutDate) nextErrors.checkOutDate = 'Check-out date is required.';
    else if (!checkOutDate) nextErrors.checkOutDate = 'Use DD/MM/YYYY.';
    if (checkInDate && checkOutDate && checkOutDate <= checkInDate) {
      nextErrors.checkOutDate = 'Check-out must be after check-in.';
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setShowRooms('payment');
  };

    const formatCardNumber = value => {
    return value
      .replace(/\D/g, '')        
      .slice(0, 16)              
      .replace(/(.{4})/g, '$1 ') 
      .trim();
  };

  const formatExpiryDate = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);

    if (digits.length <= 2) {
      return digits;
    }

    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  };

  const formatPhoneNumber = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) {
      return digits;
    }
    if (digits.length <= 6) {
      return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    }

    if (digits.length <= 8) {
      return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    }

    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  };

  const completeBooking = async () => {
    const nextErrors = {};
    Object.entries(payment).forEach(([key, value]) => {
      if (typeof value === 'boolean') return;
      if (!String(value).trim()) nextErrors[key] = 'Required';
    });
    if (!payment.email.includes('@')) nextErrors.email = 'Enter a valid email.';
    
    const cardDigits = payment.cardNumber.replace(/\D/g, '');
    const phoneDigits = payment.phone.replace(/\D/g, '');

    if (cardDigits.length !== 16) nextErrors.cardNumber = 'Enter a valid 16 digit card number.';
    if (!/^\d{2}\/\d{2}$/.test(payment.expiryDate)) {
      nextErrors.expiryDate = 'Expiration date must be in MM/YY format.';
    } else {
      const [monthText, yearText] = payment.expiryDate.split('/');

      const month = Number(monthText);
      const year = Number(`20${yearText}`);

      const today = new Date();
      const currentMonth = today.getMonth() + 1;
      const currentYear = today.getFullYear();

      if (month < 1 || month > 12) {
        nextErrors.expiryDate = 'Enter valid month.';
      } else if (year < currentYear || (year === currentYear && month < currentMonth)) {
        nextErrors.expiryDate = 'Card expiration date must be in the future.';
      }
    }
    if (phoneDigits.length !== 10) nextErrors.phone = 'Enter a valid 10 digit phone number.';
    if (!payment.clarificationApproved) nextErrors.clarificationApproved = 'Required';
    if (!payment.consentApproved) nextErrors.consentApproved = 'Required';
    if (!payment.contractApproved) nextErrors.contractApproved = 'Required';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    try {
      setSaving(true);
      const body = {
        hotel: {name: selectedHotel.name, address: selectedHotel.address, image: selectedHotel.image},
        reservationData: {
          ...reservation,
          roomCount: Number(reservation.roomCount),
          guestCount: Number(reservation.guestCount)
        },
        guestData: {
          firstName: payment.firstName,
          lastName: payment.lastName,
          email: payment.email,
          phone: payment.phone
        },
        paymentInformation: {
          paymentMethod: 'Credit Card',
          totalAmount: selectedHotel.price * Number(reservation.roomCount),
          cardInfo: {
            cardNumber: payment.cardNumber,
            cardHolder: payment.cardHolder,
            expiryDate: payment.expiryDate,
            cvv: payment.cvv
          }
        }
      };
      await api.post('/reservations', body);
      alert('Reservation completed successfully');
      setPayment(emptyPayment);
      setErrors({});
      setShowRooms(false);
      setSelectedHotel(null);
      setHasSearched(false);
      setResults([]);
    } catch {
      setPageError('Reservation could not be saved. Please check the REST service and try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-panel">
        <Spinner animation="border" role="status" />
        <span>Loading hotel data...</span>
      </div>
    );
  }

  if (selectedHotel) {
    return (
      <div>
        {pageError && <Alert variant="danger">{pageError}</Alert>}
        <Button variant="link" className="px-0 mb-3" onClick={() => setSelectedHotel(null)}>Back to results</Button>
        <h2>{selectedHotel.name}</h2>
        <Row>
          <Col md={8}>
            <Carousel interval={null}>
              {selectedHotel.gallery.map((image, index) => (
                <Carousel.Item key={image + index}>
                  <img alt={selectedHotel.name} className="d-block w-100 rounded" height="400" style={{objectFit: 'cover'}} src={image} />
                </Carousel.Item>
              ))}
            </Carousel>
          </Col>
          <Col md={4}>
            <Card>
              <Card.Body>
                <h5>Hotel Rules</h5>
                <p>Check-in 14:00</p>
                <p>No smoking</p>
                <p>{selectedHotel.stars ? `${selectedHotel.stars} star hotel` : 'Guest rating'} | {selectedHotel.rating}</p>
                <Button onClick={() => setShowRooms(true)}>Book Now</Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        <Row className="mt-4">
          <Col md={8}>
            <Card>
              <Card.Body>
                <h5>About Property</h5>
                <p>{selectedHotel.description}</p>
                <p>{selectedHotel.address}</p>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        {showRooms && showRooms !== 'payment' && (
          <Card className="mt-4">
            <Card.Body>
              <h4>Room Selection</h4>
              <Row>
                <Col md={4}>
                  <Form.Label>Room Type</Form.Label>
                  <Form.Select value={reservation.roomType} onChange={e => setReservation({...reservation, roomType: e.target.value})}>
                    <option>Standard</option>
                    <option>Deluxe</option>
                    <option>Family</option>
                  </Form.Select>
                  {errors.roomType && <small className="text-danger">{errors.roomType}</small>}
                </Col>
                <Col md={4}>
                  <Form.Label>Rooms</Form.Label>
                  <Form.Control type="number" min="1" value={reservation.roomCount} onChange={e => setReservation({...reservation, roomCount: e.target.value})} />
                  {errors.roomCount && <small className="text-danger">{errors.roomCount}</small>}
                </Col>
                <Col md={4}>
                  <Form.Label>Guests</Form.Label>
                  <Form.Control type="number" min="1" value={reservation.guestCount} onChange={e => setReservation({...reservation, guestCount: e.target.value})} />
                  {errors.guestCount && <small className="text-danger">{errors.guestCount}</small>}
                </Col>
              </Row>
              <Row className="mt-3">
                <Col md={6}>
                  <Form.Label>Check-in Date</Form.Label>
                  <Form.Control placeholder="DD/MM/YYYY" maxLength={10} value={reservation.checkInDate} onChange={e => setReservation({...reservation, checkInDate: formatBookingDate(e.target.value)})} />
                  {errors.checkInDate && <small className="text-danger">{errors.checkInDate}</small>}
                </Col>
                <Col md={6}>
                  <Form.Label>Check-out Date</Form.Label>
                  <Form.Control placeholder="DD/MM/YYYY" maxLength={10} value={reservation.checkOutDate} onChange={e => setReservation({...reservation, checkOutDate: formatBookingDate(e.target.value)})} />
                  {errors.checkOutDate && <small className="text-danger">{errors.checkOutDate}</small>}
                </Col>
              </Row>
              <Button className="mt-3" onClick={showPayment}>Book Now</Button>
            </Card.Body>
          </Card>
        )}
        {showRooms === 'payment' && (
          <Card className="mt-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h4>Payment Information</h4>
                  <p className="text-muted mb-0">Complete guest data, consent forms, and card guarantee.</p>
                </div>
                <Badge bg="success">Secure checkout</Badge>
              </div>
              <Row>
                <Col lg={8}>
                  <section className="payment-section">
                    <h5>Your Reservation Information</h5>
                    <Row>
                      <Col md={6}>
                        <Form.Label>Your Name *</Form.Label>
                        <Form.Control className="mb-1" placeholder="First Name" value={payment.firstName} onChange={e => setPayment({...payment, firstName: e.target.value})} />
                        {errors.firstName && <small className="text-danger">{errors.firstName}</small>}
                      </Col>
                      <Col md={6}>
                        <Form.Label>Your Surname *</Form.Label>
                        <Form.Control className="mb-1" placeholder="Last Name" value={payment.lastName} onChange={e => setPayment({...payment, lastName: e.target.value})} />
                        {errors.lastName && <small className="text-danger">{errors.lastName}</small>}
                      </Col>
                    </Row>
                    <Row className="mt-2">
                      <Col md={6}>
                        <Form.Label>Your Email Address *</Form.Label>
                        <Form.Control className="mb-1" placeholder="Email" value={payment.email} onChange={e => setPayment({...payment, email: e.target.value})} />
                        {errors.email && <small className="text-danger">{errors.email}</small>}
                      </Col>
                      <Col md={6}>
                        <Form.Label>Your Phone Number *</Form.Label>
                        <InputGroup>
                          <InputGroup.Text>+90</InputGroup.Text>
                          <Form.Control className="mb-1" placeholder="342 444 22 33" value={payment.phone} maxLength={13} onChange={(e) => setPayment({...payment, phone: formatPhoneNumber(e.target.value)})}/>
                        </InputGroup>
                        {errors.phone && <small className="text-danger">{errors.phone}</small>}
                      </Col>
                    </Row>
                    <Form.Check
                      className="mt-3"
                      checked={payment.clarificationApproved}
                      label={<span>I approve <a href="#">Clarification Text</a>.</span>}
                      onChange={e => setPayment({...payment, clarificationApproved: e.target.checked})}
                    />
                    {errors.clarificationApproved && <small className="text-danger d-block">{errors.clarificationApproved}</small>}
                    <Form.Check checked={payment.consentApproved}
                      label={<span>I approve <a href="#">Consent Form</a>.</span>}
                      onChange={e => setPayment({...payment, consentApproved: e.target.checked})}
                    />
                    {errors.consentApproved && <small className="text-danger d-block">{errors.consentApproved}</small>}
                  </section>
                  <section className="payment-section mt-4">
                    <h5>Payment Options</h5>
                    <div className="payment-option">
                      <strong className="d-block mb-3">Guarantee by credit card</strong>

                      <Form.Label className="d-block">Name on the card</Form.Label>
                      <InputGroup>
                        <InputGroup.Text>Card</InputGroup.Text>
                        <Form.Control placeholder="Name on the card" value={payment.cardHolder} onChange={(e) => setPayment({...payment, cardHolder: e.target.value})} />
                      </InputGroup>
                      {errors.cardHolder && <small className="text-danger d-block mt-1">{errors.cardHolder}</small>}

                      <Form.Label className="d-block mt-3">Card Number</Form.Label>
                      <InputGroup>
                        <InputGroup.Text>No.</InputGroup.Text>
                        <Form.Control placeholder="Card Number" value={payment.cardNumber} maxLength={19} onChange={(e) => setPayment({...payment, cardNumber: formatCardNumber(e.target.value)})} />
                      </InputGroup>
                      {errors.cardNumber && <small className="text-danger d-block mt-1">{errors.cardNumber}</small>}

                      <Row className="mt-3">
                        <Col>
                          <Form.Label className="d-block">Expiration Date</Form.Label>
                          <Form.Control placeholder="MM/YY" value={payment.expiryDate} maxLength={5} onChange={(e) => setPayment({...payment, expiryDate: formatExpiryDate(e.target.value)})} />
                          {errors.expiryDate && <small className="text-danger d-block mt-1">{errors.expiryDate}</small>}
                        </Col>

                        <Col>
                          <Form.Label className="d-block">Security Number</Form.Label>
                          <Form.Control placeholder="CVC" value={payment.cvv} maxLength={3} onChange={(e) => setPayment({...payment, cvv: e.target.value.replace(/\D/g, '').slice(0, 3)})} />
                          {errors.cvv && <small className="text-danger d-block mt-1">{errors.cvv}</small>}
                        </Col>
                      </Row>

                      <Form.Check
                        className="mt-3"
                        checked={payment.contractApproved}
                        label={<span>I have read <a href="#">Preliminary Information Form</a> and <a href="#">Distance Sales Contract</a> and I agree.</span>}
                        onChange={(e) => setPayment({...payment, contractApproved: e.target.checked})}
                      />
                      {errors.contractApproved && <small className="text-danger d-block mt-1">{errors.contractApproved}</small>}

                      <div className="text-end">
                        <Button className="mt-3" disabled={saving} onClick={completeBooking}>
                          {saving ? 'Saving...' : 'Complete the Booking'}
                        </Button>
                      </div>
                    </div>
                  </section>
                </Col>
                <Col lg={4}>
                  <Card className="booking-summary">
                    <Card.Body>
                      <h5>Booking Summary</h5>
                      <ListGroup variant="flush">
                        <ListGroup.Item><strong>Hotel:</strong> {selectedHotel.name}</ListGroup.Item>
                        <ListGroup.Item><strong>Room:</strong> {reservation.roomType}</ListGroup.Item>
                        <ListGroup.Item><strong>Rooms:</strong> {reservation.roomCount}</ListGroup.Item>
                        <ListGroup.Item><strong>Guests:</strong> {reservation.guestCount}</ListGroup.Item>
                        <ListGroup.Item><strong>Check-in:</strong> {formatDisplayDate(reservation.checkInDate)}</ListGroup.Item>
                        <ListGroup.Item><strong>Check-out:</strong> {formatDisplayDate(reservation.checkOutDate)}</ListGroup.Item>
                        <ListGroup.Item><strong>Total:</strong> ${selectedHotel.price * Number(reservation.roomCount)}</ListGroup.Item>
                      </ListGroup>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div>
      {pageError && <Alert variant="danger">{pageError}</Alert>}
      <Card className="p-3">
        <Form onSubmit={event => {
          event.preventDefault();
          handleSearch();
        }}>
        <Row className="g-2">
          <Col md={3}>
            <Form.Label>Hotel or City</Form.Label>
            <Form.Control placeholder="Search hotels or cities" value={search} onChange={e => setSearch(e.target.value)} />
            {errors.search && <small className="text-danger">{errors.search}</small>}
          </Col>
          <Col md={2}>
            <Form.Label>Check-in Date</Form.Label>
            <Form.Control placeholder="DD/MM/YYYY" maxLength={10} value={reservation.checkInDate} onChange={e => setReservation({...reservation, checkInDate: formatBookingDate(e.target.value)})} />
            {errors.checkInDate && <small className="text-danger">{errors.checkInDate}</small>}
          </Col>
          <Col md={2}>
            <Form.Label>Check-out Date</Form.Label>
            <Form.Control placeholder="DD/MM/YYYY" maxLength={10} value={reservation.checkOutDate} onChange={e => setReservation({...reservation, checkOutDate: formatBookingDate(e.target.value)})} />
            {errors.checkOutDate && <small className="text-danger">{errors.checkOutDate}</small>}
          </Col>
          <Col md={2}>
            <Form.Label>Guests</Form.Label>
            <Form.Control type="number" min="1" value={reservation.guestCount} onChange={e => setReservation({...reservation, guestCount: e.target.value})} />
            {errors.guestCount && <small className="text-danger">{errors.guestCount}</small>}
          </Col>
          <Col md={2}>
            <Form.Label>Rooms</Form.Label>
            <Form.Control type="number" min="1" value={reservation.roomCount} onChange={e => setReservation({...reservation, roomCount: e.target.value})} />
            {errors.roomCount && <small className="text-danger">{errors.roomCount}</small>}
          </Col>
          <Col md={1} className="search-button-col">
            <Button className="w-100" disabled={searching} type="submit">
              {searching ? '...' : 'Search'}
            </Button>
          </Col>
        </Row>
        </Form>
      </Card>

      {!hasSearched ? (
        <>
          <h3 className="section-title">Deals and Discounts</h3>
          <Row>
            {deals.map(deal => (
              <Col md={3} className="mb-3" key={deal.id}>
                <Card className="hotel-card" onClick={() => handleDealClick(deal)}>
                  <Card.Img alt={deal.title} height="180" style={{objectFit: 'cover'}} src={deal.image} />
                  <Card.Body>
                    <Card.Title>{deal.title}</Card.Title>
                    <Card.Text>{deal.description}</Card.Text>
                    <Button
                      variant="link"
                      className="p-0"
                      onClick={event => {
                        event.stopPropagation();
                        handleDealClick(deal);
                      }}
                    >
                      Learn More
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
          <h3 className="section-title">Popular Searches</h3>
          <Carousel indicators={false} interval={null}>
            {popular.map(item => (
              <Carousel.Item key={item.id}>
                <Card className="hotel-card" onClick={() => handlePopularSearch(item.city)}>
                  <Card.Img alt={item.city} height="350" style={{objectFit: 'cover'}} src={item.image} />
                  <Carousel.Caption><h3>{item.city}</h3></Carousel.Caption>
                </Card>
              </Carousel.Item>
            ))}
          </Carousel>
        </>
      ) : (
        <>
          <div className="d-flex justify-content-between align-items-center mt-4">
            <h3>Search Results</h3>
          </div>
          {results.length === 0 ? (
            <Alert variant="info">No hotels found for this search.</Alert>
          ) : (
            <Row className="search-results-grid">
              {results.map(hotel => (
                <Col lg={3} md={4} sm={6} className="mb-3" key={hotel.id}>
                  <Card className="hotel-card" onClick={() => setSelectedHotel(hotel)}>
                    <Card.Img alt={hotel.name} height="180" style={{objectFit: 'cover'}} src={hotel.image} />
                    <Card.Body>
                      <Card.Title>{hotel.name}</Card.Title>
                      <small>{hotel.city} | Rating {hotel.rating}</small>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
          {results.length > 0 && (
            <>
              <h3 className="section-title">Popular Searches</h3>
              <Carousel indicators={false} interval={null}>
                {popular.map(item => (
                  <Carousel.Item key={item.id}>
                    <Card className="hotel-card" onClick={() => handlePopularSearch(item.city)}>
                      <Card.Img alt={item.city} height="350" style={{objectFit: 'cover'}} src={item.image} />
                      <Carousel.Caption><h3>{item.city}</h3></Carousel.Caption>
                    </Card>
                  </Carousel.Item>
                ))}
              </Carousel>
            </>
          )}
        </>
      )}
    </div>
  );
}
