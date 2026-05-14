import { auth } from './firebase-config.js';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import './components/MainFooter.js';


const initializeApp = async () => {
  onAuthStateChanged(auth, (user) => {
    const currentPage = window.location.pathname;
    console.log(currentPage);
    
    if (user) {
      const isPublicPage =
        currentPage === '/' ||
        currentPage === '/index' ||
        currentPage === '/login' ||
        currentPage === '/signup';
      if (isPublicPage) {
        window.location.replace('/dashboard');
      }
    } else {
      const isPrivatePage =
        currentPage === '/dashboard' ||
        currentPage === '/transaction' ||
        currentPage === '/add_category' ||
        currentPage === '/profile';

      if (isPrivatePage) {
        window.location.replace('/login');
      }
    }
  });
};
document.addEventListener('DOMContentLoaded', initializeApp);
