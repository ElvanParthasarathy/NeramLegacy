import React, { useState, useEffect } from 'react';
import { db } from "../../firebase";
import { ref, onValue, update } from "firebase/database";
import { adminEmails } from "../../data/admins"; 
import { 
  RiShieldUserLine, 
  RiUserAddLine, 
  RiUserUnfollowLine, 
  RiSearchLine, 
  RiLockPasswordLine,
  RiUserStarLine,
  RiDownloadCloud2Line,
  RiUserSearchLine,
  RiEyeLine
} from 'react-icons/ri';

const AdminRoleManager = ({ userProfile }) => {
  const [users, setUsers] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [isDirectoryLoaded, setIsDirectoryLoaded] = useState(false);
  const [currentView, setCurrentView] = useState(null);

  // 1. Listen for View Changes (Preview Mode Logic)
  useEffect(() => {
    const syncView = () => {
      const saved = sessionStorage.getItem("admin_preview_session");
      if (saved) {
        setCurrentView(JSON.parse(saved));
      } else {
        setCurrentView(userProfile);
      }
    };

    syncView(); // Initial check
    window.addEventListener('adminViewChanged', syncView);
    return () => window.removeEventListener('adminViewChanged', syncView);
  }, [userProfile]);

  // 2. Fetch User Database
  useEffect(() => {
    const usersRef = ref(db, 'users');
    const unsub = onValue(usersRef, (snapshot) => {
      setUsers(snapshot.exists() ? snapshot.val() : {});
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const isSpecialAdmin = (email) => adminEmails.includes(email);

  // Check if we are currently looking at a preview that is NOT our real class
  const isPreviewModeActive = currentView && userProfile && (
    currentView.batch !== userProfile.batch ||
    currentView.department !== userProfile.department ||
    currentView.section !== userProfile.section
  );

  const updateRole = async (uid, newRole) => {
    const action = newRole === 'admin' ? "Grant Admin Access" : "Remove Admin Access";
    if (!window.confirm(`Are you sure you want to ${action}?`)) return;

    try {
      await update(ref(db, `users/${uid}`), { role: newRole });
      alert(`Success: User role updated.`);
    } catch (err) { 
      alert("Error: " + err.message); 
    }
  };

  if (loading) return <div className="admin-loader">Syncing Permissions...</div>;

  return (
    <div className="admin-subpage animate-fade-in">
      <div className="section-header-main">
        <h1><RiShieldUserLine /> Admin Management</h1>
        <p>Manage System Admins and promote new users from the database.</p>
        
        {/* PREVIEW MODE INDICATOR TAG */}
        {isPreviewModeActive && (
          <div className="preview-mode-banner-tag">
            <RiEyeLine /> Viewing as: {currentView.batch} | {currentView.department} | {currentView.section}
          </div>
        )}
      </div>

      {/* --- SECTION 1: ADD NEW ADMIN --- */}
      <div className="admin-section promotion-area">
        <h2 className="section-title"><RiUserAddLine /> Add New Admin</h2>
        
        {!isDirectoryLoaded ? (
          <div className="load-directory-box">
            <button className="btn-mac-apply" onClick={() => setIsDirectoryLoaded(true)} style={{ width: 'auto', padding: '10px 24px' }}>
              <RiDownloadCloud2Line /> Fetch User Database
            </button>
            <p className="hint-text">Load the full directory to promote students.</p>
          </div>
        ) : (
          <div className="admin-card search-card animate-pop-in">
            <div className="search-box-mac">
              <RiSearchLine />
              <input 
                type="text" 
                placeholder="Search by Name or Email..." 
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
              />
            </div>
          </div>
        )}

        {isDirectoryLoaded && searchTerm && (
          <div className="search-results-overlay-mac">
            {Object.entries(users)
              .filter(([_, u]) => 
                u.role !== 'admin' && 
                !isSpecialAdmin(u.email) &&
                (u.displayName?.toLowerCase().includes(searchTerm) || u.email?.toLowerCase().includes(searchTerm))
              )
              .map(([uid, u]) => {
                // Determine if this user belongs to the current "View" or the "Real" profile
                const isFromMyRealClass = u.batch === userProfile?.batch && u.section === userProfile?.section;
                const isFromCurrentPreview = u.batch === currentView?.batch && u.section === currentView?.section;

                return (
                  <div key={uid} className="role-item-card promotion-result animate-pop-in">
                    <div className="item-info">
                      <div className="user-avatar-circle-mini">
                        <img src={u.photoURL || `https://ui-avatars.com/api/?name=${u.displayName}&background=random`} alt="" />
                      </div>
                      <div className="details">
                        <h4>
                          {u.displayName}
                          {isFromCurrentPreview && <span className="view-tag-tiny">In View</span>}
                        </h4>
                        <p>{u.email} • {u.batch}</p>
                      </div>
                    </div>
                    <button className="btn-mac-apply" style={{ width: 'auto', fontSize: '12px', height: '32px' }} onClick={() => updateRole(uid, 'admin')}>
                      <RiUserStarLine /> Grant Admin
                    </button>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <div className="dropdown-divider" style={{ margin: '30px 0' }}></div>

      {/* --- SECTION 2: ACTIVE ADMINS LIST --- */}
      <div className="admin-section">
        <h2 className="section-title"><RiUserSearchLine /> Active Administrators</h2>
        <div className="admin-role-list-mac">
          {Object.entries(users)
            .filter(([_, u]) => u.role === 'admin' || isSpecialAdmin(u.email))
            .sort((a, b) => (a[1].displayName || "").localeCompare(b[1].displayName || ""))
            .map(([uid, u]) => (
              <div key={uid} className={`role-item-card-mac ${isSpecialAdmin(u.email) ? 'special-admin-mac' : ''}`}>
                <div className="item-info">
                  <div className="user-avatar-circle">
                    <img src={u.photoURL || `https://ui-avatars.com/api/?name=${u.displayName}&background=random`} alt="" />
                  </div>
                  <div className="details">
                    <h4>
                      {u.displayName} 
                      {isSpecialAdmin(u.email) && <span className="system-tag-mac"><RiLockPasswordLine /> SYSTEM</span>}
                    </h4>
                    <p>{u.email}</p>
                  </div>
                </div>
                
                <div className="actions">
                  {isSpecialAdmin(u.email) ? (
                    <span className="protected-label-mac">Core System Admin</span>
                  ) : (
                    <button className="btn-mac-reset" style={{ width: 'auto', height: '34px', padding: '0 15px' }} onClick={() => updateRole(uid, 'student')}>
                      <RiUserUnfollowLine /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default AdminRoleManager;