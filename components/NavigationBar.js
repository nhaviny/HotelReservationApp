'use client';
import Link from 'next/link';
import {Navbar,Nav,Container} from 'react-bootstrap';
export default function NavigationBar(){
return <Navbar bg='dark' variant='dark' expand='lg'><Container><Navbar.Brand>Hotel Booking</Navbar.Brand><Nav><a href="/" className="nav-link">Home</a><Link href='/reservations' className='nav-link'>My Reservations</Link></Nav></Container></Navbar>
}
