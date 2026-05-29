'use client';

import {Alert, Button} from 'react-bootstrap';

export default function Error({error, reset}) {
  return (
    <Alert variant="danger">
      <Alert.Heading>Home page error</Alert.Heading>
      <p>{error?.message || 'Something went wrong while loading the home page.'}</p>
      <Button variant="outline-danger" onClick={reset}>Try again</Button>
    </Alert>
  );
}
