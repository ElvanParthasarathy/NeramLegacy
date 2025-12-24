import React, { useState } from "react";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { ref, set, serverTimestamp } from "firebase/database";
import { Link, useNavigate } from "react-router-dom";

// 1. IMPORT DATE PICKER
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// 2. IMPORT THE LOGO ASSET
import Logo from "../assets/neramv.svg";

const SignupPage = () => {
  const [formData, setFormData] = useState({
    name: "", email: "", password: "", dob: null, phone: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const navigate = useNavigate();

  // CUSTOM INPUT COMPONENT: Restores the missing box styling
  const GlassDateInput = React.forwardRef(({ value, onClick, placeholder }, ref) => (
    <input
      ref={ref}
      className="glass-input"
      value={value}
      onClick={onClick}
      placeholder={placeholder}
      readOnly 
    />
  ));

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsSigningUp(true);
    
    try {
      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      // Update the Auth Profile to include the name immediately
      await updateProfile(user, {
        displayName: formData.name,
      });

      // [CRITICAL] Initialize Database record so they appear in User Management
      await set(ref(db, `users/${user.uid}`), {
        uid: user.uid,
        displayName: formData.name, // Used by Admin Panel
        email: formData.email,
        mobile: formData.phone,      // Used by Admin Panel
        birthday: formData.dob ? formData.dob.toISOString().split('T')[0] : "", 
        photoURL: "",               // Placeholder for manual signups
        role: "student",
        joinedAt: serverTimestamp(),
        lastLogin: new Date().toISOString()
      });

      alert("Registration Successful!");
      navigate("/"); 
    } catch (error) {
      alert(error.message);
      setIsSigningUp(false);
    }
  };

  if (isSigningUp) {
    return (
      <div className="loader-overlay">
        <div className="liquid-loader"></div>
        <div className="loading-text">CREATING ACCOUNT</div>
      </div>
    );
  }

  return (
    <div className="signup-body-wrapper">
      <div className="glass-signup-card">
        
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
        <p className="brand-subtitle">Create Student Account</p>

        <form onSubmit={handleSignup} style={{ width: '100%' }}>
          
          <div className="input-group">
            <input 
              type="text" 
              className="glass-input" 
              placeholder="Full Name" 
              required 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})} 
            />
          </div>
          
          <div className="input-group">
            <input 
              type="email" 
              className="glass-input" 
              placeholder="Email Address" 
              required 
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})} 
            />
          </div>

          <div className="input-group">
            <input 
              type="tel" 
              className="glass-input" 
              placeholder="Phone Number" 
              required 
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})} 
            />
          </div>
          
          <div className="input-group date-picker-group">
            <DatePicker 
              selected={formData.dob}
              onChange={(date) => setFormData({...formData, dob: date})}
              dateFormat="dd/MM/yyyy"
              placeholderText="Date of Birth (dd/MM/yyyy)"
              showYearDropdown
              scrollableYearDropdown
              yearDropdownItemNumber={100}
              dropdownMode="select" 
              required
              customInput={<GlassDateInput />} 
              popperPlacement="bottom-start"
            />
            <div className="calendar-icon-btn" style={{ pointerEvents: 'none' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            </div>
          </div>
          
          <div className="input-group">
            <input 
              type={showPassword ? "text" : "password"} 
              className="glass-input" 
              placeholder="Password" 
              required 
              style={{ paddingRight: '40px' }}
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})} 
            />
            <button 
              type="button" 
              className="eye-icon-btn"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? "Hide Password" : "Show Password"}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11-8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              )}
            </button>
          </div>
          
          <button type="submit" className="signup-btn">
            Register
          </button>
          
          <div className="bottom-links">
            Already have an account? 
            <Link to="/login" className="link-blue">Sign In</Link>
          </div>

        </form>

      </div>
    </div>
  );
};

export default SignupPage;