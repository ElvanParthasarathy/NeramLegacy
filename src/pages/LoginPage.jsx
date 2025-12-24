import React, { useState } from "react";
import { auth, googleProvider, db } from "../firebase";
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail 
} from "firebase/auth";
import { ref, update, get } from "firebase/database"; // Added 'get'
import { Link, useNavigate } from "react-router-dom";

// IMPORT THE LOGO ASSET
import Logo from "../assets/neramv.svg";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false); 
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const navigate = useNavigate();

  // ---- SYNC LOGIC: DATABASE UPDATER ----
  const syncUserToDatabase = async (user) => {
    const userRef = ref(db, `users/${user.uid}`);
    
    // 1. Fetch current data from Database to see if an Admin set a custom name
    const snapshot = await get(userRef);
    
    const updatePayload = {
      uid: user.uid,
      email: user.email,
      photoURL: user.photoURL || "",
      lastLogin: new Date().toISOString(),
    };

    // 2. CRITICAL: Only use the Google/Auth name if the user is NEW 
    // or if their displayName in the database is empty.
    // This prevents the Admin-assigned name from being overwritten.
    if (!snapshot.exists() || !snapshot.val().displayName) {
      updatePayload.displayName = user.displayName || "New User";
    }

    await update(userRef, updatePayload);
  };

  // ---- LOGIC HANDLERS ----
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserToDatabase(result.user);
      navigate("/");
    } catch (err) {
      console.error(err);
      setIsLoggingIn(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await syncUserToDatabase(result.user);
      navigate("/");
    } catch (err) {
      alert("Invalid Email or Password.");
      setIsLoggingIn(false);
    }
  };

  const handleForgotPassword = () => {
    if (!email) {
      alert("Please enter your email address in the box first.");
      return;
    }
    sendPasswordResetEmail(auth, email)
      .then(() => alert("A password reset link has been sent to your inbox!"))
      .catch((err) => alert("Error: " + err.message));
  };

  // ---- RENDER: FLUID LOADING STATE ----
  if (isLoggingIn) {
    return (
      <div className="loader-overlay">
        <div className="liquid-loader"></div>
        <div className="loading-text">AUTHENTICATING</div>
      </div>
    );
  }

  return (
    <div className="login-body-wrapper">
      <div className="glass-login-card">
        
        <img 
          src={Logo} 
          alt="RMD Neram Logo" 
          style={{ 
            height: '60px', 
            width: 'auto', 
            display: 'block', 
            margin: '0 auto 10px auto' 
          }} 
        />
        <p className="brand-subtitle">Department Portal Access</p>

        <button onClick={handleGoogleLogin} className="google-btn">
          <img src="https://www.google.com/favicon.ico" alt="Google" width="18" height="18" />
          Sign in with Google
        </button>

        <div className="divider"><span>Or Manual Login</span></div>

        <form onSubmit={handleEmailLogin} style={{ width: '100%' }}>
          <div className="input-group">
            <input 
              type="email" 
              className="glass-input" 
              placeholder="Email Address" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div className="input-group">
            <input 
              type={showPassword ? "text" : "password"} 
              className="glass-input" 
              placeholder="Password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button 
              type="button" 
              className="eye-icon-btn"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11-8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              )}
            </button>
          </div>

          <button type="submit" className="login-btn">
            Sign In
          </button>

          <div className="bottom-links">
            <Link to="/signup" className="link-text link-blue">New Registration</Link>
            <span onClick={handleForgotPassword} className="link-text" style={{cursor: 'pointer'}}>Forgot Password?</span>
          </div>
        </form>

      </div>
    </div>
  );
};

export default LoginPage;