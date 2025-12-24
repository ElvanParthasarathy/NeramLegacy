import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { auth, googleProvider, db } from "../firebase"; // Added db
import { signInWithPopup, signOut } from "firebase/auth";
import { ref, onValue } from "firebase/database"; // Added Database functions
import Logo from "../assets/neramv.svg"; 

const Navbar = ({ user, isAdmin }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [dbUser, setDbUser] = useState(null); // Local state for live database data
  const location = useLocation();
  const popupRef = useRef(null);

  // --- NEW: FETCH LIVE NAME FROM DATABASE ---
  useEffect(() => {
    if (!user) {
      setDbUser(null);
      return;
    }

    // Reference to the user's specific node in Realtime Database
    const userRef = ref(db, `users/${user.uid}`);
    
    // Listen for changes. This updates INSTANTLY if you change it in User Management.
    const unsubscribe = onValue(userRef, (snapshot) => {
      if (snapshot.exists()) {
        setDbUser(snapshot.val());
      }
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) setIsPopupOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Determine the display name (Priority: Database > Auth > "User")
  const displayName = dbUser?.displayName || user?.displayName || "User";

  return (
    <aside className="sidebar">
      <div className="sidebar-branding">
        <Link to="/" className="logo-link">
          <img 
            src={Logo} 
            alt="Rmd Neram Logo" 
            style={{ height: '30px', width: 'auto', display: 'block' }} 
          />
        </Link>
      </div>

      <nav className="sidebar-nav">
        {["/", "/schedule", "/calendar", "/college-sites", "/contact"].map((path) => {
          const label =
            path === "/"
              ? "Home"
              : path
                  .replace("/", "")
                  .replace(/-/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase());

          return (
            <Link
              key={path}
              to={path}
              replace={location.pathname !== "/" || path === "/"} 
              className={`nav-link ${location.pathname === path ? "active" : ""}`}
            >
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="user-auth-zone" ref={popupRef}>
        {!user ? (
          <button onClick={() => signInWithPopup(auth, googleProvider)} className="login-btn">STAFF LOGIN</button>
        ) : (
          <div className="profile-container">
            <div className="profile-trigger" onClick={() => setIsPopupOpen(!isPopupOpen)}>
              <div className="user-avatar-circle">
                {user.photoURL ? <img src={user.photoURL} alt="User" /> : <i className="ri-user-3-fill"></i>}
              </div>
              <div className="trigger-text">
                {/* Use the live displayName from state */}
                <span className="first-name">{displayName.split(' ')[0]}</span>
                <p className="role-subtext">{isAdmin ? "Admin" : "Student"}</p>
              </div>
            </div>

            {isPopupOpen && (
              <div className="logout-popup-solid">
                <div className="dropdown-info">
                  <h3 style={{ margin: '0 0 5px 0' }}>Hi, {displayName}</h3>
                  <span className="p-email-small">{user.email}</span>
                </div>
                
                <hr className="dropdown-divider" style={{margin: '15px 0', opacity: 0.1}} />
                
                <div className="popup-actions" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <Link 
                    to="/settings" 
                    className="popup-link-btn" 
                    onClick={() => setIsPopupOpen(false)}
                    style={{ 
                      textDecoration: 'none', 
                      color: 'inherit', 
                      fontSize: '0.9rem', 
                      padding: '10px', 
                      borderRadius: '8px', 
                      backgroundColor: '#f5f5f5', 
                      textAlign: 'center',
                      fontWeight: '500'
                    }}
                  >
                    Settings
                  </Link>

                  {isAdmin && (
                    <Link 
                      to="/admin" 
                      className="popup-link-btn" 
                      onClick={() => setIsPopupOpen(false)}
                      style={{ 
                        textDecoration: 'none', 
                        color: '#1a73e8', 
                        fontSize: '0.9rem', 
                        padding: '10px', 
                        borderRadius: '8px', 
                        backgroundColor: '#e8f0fe', 
                        textAlign: 'center', 
                        fontWeight: 'bold' 
                      }}
                    >
                      Admin Panel
                    </Link>
                  )}
                </div>

                <hr className="dropdown-divider" style={{margin: '15px 0', opacity: 0.1}} />
                
                <button 
                  onClick={() => signOut(auth)} 
                  className="popup-logout-btn"
                  style={{ width: '100%', padding: '10px' }}
                >
                  Sign Out of Neram
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Navbar;