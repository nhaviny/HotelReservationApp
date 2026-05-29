import './globals.css';
import NavigationBar from '../components/NavigationBar';
export const metadata={title:'CS391 Project 2'};
export default function RootLayout({children}){
return <html><body><NavigationBar/><main className='container py-4'>{children}</main></body></html>
}
