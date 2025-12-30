import React, { useState, useRef } from "react";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { ref, set, serverTimestamp } from "firebase/database";
import { Link, useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Logo from "../assets/neramv.svg";

const SignupPage = () => {
  const [formData, setFormData] = useState({
    name: "", email: "", password: "", dob: null, phone: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const navigate = useNavigate();
  
  // 1. Ref to trigger calendar from the icon
  const datePickerRef = useRef(null);

  // 2. Custom Input that looks exactly like the others
  const GlassDateInput = React.forwardRef(({ value, onClick, placeholder }, ref) => (
    <input
      ref={ref}
      className="glass-input"
      value={value}
      onClick={onClick}
      placeholder={placeholder}
      readOnly // Prevents typing, forces picking
    />
  ));

  // --- HELPER: SPLIT NAME INTELLIGENTLY ---
  const splitName = (fullName) => {
    const cleanName = fullName.trim();
    const lastSpaceIndex = cleanName.lastIndexOf(" ");
    
    if (lastSpaceIndex === -1) {
      return { first: cleanName, last: "" };
    }
    
    return {
      first: cleanName.substring(0, lastSpaceIndex),
      last: cleanName.substring(lastSpaceIndex + 1)
    };
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsSigningUp(true);
    
    try {
      // 1. Create Auth User
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      // 2. Update Auth Profile
      await updateProfile(user, { displayName: formData.name });

      // 3. Calculate Name Parts
      const { first, last } = splitName(formData.name);

      // 4. Save to Database (Including new split fields and initialized placeholders)
      await set(ref(db, `users/${user.uid}`), {
        uid: user.uid,
        displayName: formData.name,
        firstName: first, // Saved Cleanly
        lastName: last,   // Saved Cleanly
        email: formData.email,
        mobile: formData.phone,
        birthday: formData.dob ? formData.dob.toISOString().split('T')[0] : "", 
        photoURL: "",
        role: "student",
        joinedAt: serverTimestamp(),
        lastLogin: new Date().toISOString(),
        // Initialize empty fields so Settings page works immediately
        batch: "",
        department: "",
        section: "",
        registerNo: "",
        gender: "",
        linkedin: "",
        github: ""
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
        <img src={Logo} alt="RMD Neram Logo" />
        <p className="brand-subtitle">Create Student Account</p>

        <form onSubmit={handleSignup} style={{ width: '100%' }}>
          
          <div className="input-group">
            <input type="text" className="glass-input" placeholder="Full Name" required 
              value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          
          <div className="input-group">
            <input type="email" className="glass-input" placeholder="Email Address" required 
              value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
          </div>

          <div className="input-group">
            <input type="tel" className="glass-input" placeholder="Phone Number" required 
              value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
          </div>
          
          {/* --- FIXED DOB SECTION WITH ICON --- */}
          <div className="input-group date-picker-group">
            <DatePicker 
              ref={datePickerRef}
              selected={formData.dob}
              onChange={(date) => setFormData({...formData, dob: date})}
              dateFormat="dd/MM/yyyy"
              placeholderText="Date of Birth"
              showYearDropdown
              scrollableYearDropdown
              yearDropdownItemNumber={100}
              dropdownMode="select" 
              required
              customInput={<GlassDateInput />} 
              popperPlacement="bottom-start"
            />
            
            {/* Calendar Icon Button (Triggers DatePicker) */}
            <button 
              type="button" 
              className="calendar-icon-btn"
              onClick={() => datePickerRef.current.setFocus()} 
              title="Open Calendar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </button>
          </div>
          
          <div className="input-group">
            <input type={showPassword ? "text" : "password"} className="glass-input" placeholder="Password" required 
              value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
            
            {/* Show/Hide Text Button */}
            <button type="button" className="eye-icon-btn" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          
          <button type="submit" className="signup-btn">Register</button>
          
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