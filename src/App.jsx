import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { ref, onValue, get } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";

// Styles
import "./App.css"; 
import "./mobile.css"; 
import "./mobileapp.css"; 

// Data & Components
import { adminEmails } from "./data/admins";
import Navbar from "./components/Navbar";
import MobileNavbar from "./components/MobileNavbar";
import Footer from "./components/Footer";
import Home from "./pages/Home"; 
import Schedule from "./pages/Schedule";
import Calendar from "./pages/Calendar";
import CollegeSites from "./pages/CollegeSites";
import Contact from "./pages/Contact";
import LoginPage from "./pages/LoginPage"; 
import SignupPage from "./pages/SignupPage"; 
import Settings from "./pages/Settings";
import AdminPanel from "./pages/AdminPanel";

function AppContent({ user, isAdminUser, liveData, generalUpdate, isMobile, loading }) {
  const navigate = useNavigate();
  const location = useLocation();

  // [CRITICAL] Back-Button Interceptor for Mobile maintained
  useEffect(() => {
    if (!isMobile || !user) return;

    if (location.pathname !== "/" && window.history.length === 1) {
      window.history.replaceState(null, '', '/');
      window.history.pushState(null, '', location.pathname);
    }

    const handleBackButton = () => {
      if (location.pathname !== "/") {
        navigate("/", { replace: true });
      }
    };

    window.addEventListener("popstate", handleBackButton);
    return () => window.removeEventListener("popstate", handleBackButton);
  }, [location.pathname, isMobile, user, navigate]);

  if (loading) return (
    <div className="ios-loader-container">
      <div className="ios-spinner"></div>
      <p>VERIFYING ACCESS...</p>
    </div>
  );

  return (
    <>
      {!user ? (
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      ) : (
        <div id="app-shell" className={isMobile ? "mobile-mode-active" : "desktop-mode-active"}>
          <MobileNavbar isAdmin={isAdminUser} />
          
          <div className="sidebar">
            <Navbar user={user} isAdmin={isAdminUser} />
          </div>
          
          <main id="main-viewport">
            <div className="main-content-area">
              <Routes>
                {/* Standard Pages */}
                <Route path="/" element={<Home user={user} isAdmin={isAdminUser} liveData={liveData} generalUpdate={generalUpdate} />} />
                <Route path="/schedule" element={<Schedule />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/college-sites" element={<CollegeSites />} />
                <Route path="/contact" element={<Contact />} />
                
                {/* Unified Settings Route (Sidebar handles internal tabs) */}
                <Route path="/settings" element={<Settings />} />
                
                {/* Unified Admin Route (Sidebar handles internal modules) */}
                <Route 
                  path="/admin" 
                  element={isAdminUser ? <AdminPanel /> : <Navigate to="/" replace />} 
                />

                {/* Catch-all Redirect */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <Footer />
          </main>
        </div>
      )}
    </>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [liveData, setLiveData] = useState({});
  const [generalUpdate, setGeneralUpdate] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const updatesRef = ref(db, 'updates');
    const generalRef = ref(db, 'general_updates');
    
    onValue(updatesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setLiveData(data);
    });

    onValue(generalRef, (snapshot) => {
      const data = snapshot.val();
      if (data && data.text) setGeneralUpdate(data.text);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        // Admin verification logic
        const isFileAdmin = adminEmails.includes(u.email);
        setUser(u);
        const userRef = ref(db, `users/${u.uid}`);
        const snapshot = await get(userRef);
        const isDbAdmin = snapshot.exists() && snapshot.val().role === 'admin';
        
        setIsAdminUser(isFileAdmin || isDbAdmin);
        setLoading(false);
      } else {
        setUser(null);
        setIsAdminUser(false);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <BrowserRouter>
      <AppContent 
        user={user} 
        isAdminUser={isAdminUser} 
        liveData={liveData} 
        generalUpdate={generalUpdate} 
        isMobile={isMobile} 
        loading={loading}
      />
    </BrowserRouter>
  );
}

export default App;