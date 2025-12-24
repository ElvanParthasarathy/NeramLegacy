import React, { useState, useEffect } from 'react';
import { auth, db } from "../../firebase";
import { ref, update, onValue } from "firebase/database";
import { updateProfile } from "firebase/auth";
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { 
  RiUserLine, RiPhoneLine, RiCake2Line, RiGenderlessLine, 
  RiEditLine, RiLinkedinBoxFill, RiGithubFill, RiHashtag, 
  RiBuilding4Line, RiSave3Line, RiCloseLine, RiRefreshLine 
} from 'react-icons/ri';

const PersonalInfo = () => {
  const user = auth.currentUser;
  const [editing, setEditing] = useState({});
  const [hierarchy, setHierarchy] = useState({});
  const [nameData, setNameData] = useState({ first: '', last: '' });
  
  const [formData, setFormData] = useState({
    displayName: user?.displayName || '',
    gender: '',
    mobile: '',
    birthday: '',
    photoURL: user?.photoURL || '',
    registerNo: '',
    department: '',
    batch: '',
    section: '',
    linkedin: '',
    github: ''
  });

  const [originalData, setOriginalData] = useState({});

  useEffect(() => {
    if (!user) return;

    // 1. Fetch Hierarchy for dropdowns
    onValue(ref(db, 'academic_hierarchy'), (snap) => {
      if (snap.exists()) setHierarchy(snap.val());
    });

    // 2. Fetch User Profile
    const userRef = ref(db, `users/${user.uid}`);
    onValue(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setFormData(prev => ({ ...prev, ...data }));
        setOriginalData(data);
      }
    });
  }, [user]);

  const toggleEdit = (field) => {
    if (field === 'name') {
      const parts = formData.displayName.split(" ");
      setNameData({ first: parts[0] || "", last: parts.slice(1).join(" ") || "" });
    }
    setEditing(prev => ({ ...prev, [field]: true }));
  };

  const cancelEdit = (field) => {
    if (field === 'academic') {
        setFormData(prev => ({ 
            ...prev, 
            batch: originalData.batch || '', 
            department: originalData.department || '', 
            section: originalData.section || '' 
        }));
    } else {
        setFormData(prev => ({ ...prev, [field]: originalData[field] || '' }));
    }
    setEditing(prev => ({ ...prev, [field]: false }));
  };

  const handleSave = async (field) => {
    try {
      let updateObj = {};
      if (field === 'name') {
        const full = `${nameData.first} ${nameData.last}`.trim();
        await updateProfile(user, { displayName: full });
        updateObj = { displayName: full };
      } else if (field === 'academic') {
        updateObj = { 
          batch: formData.batch, 
          department: formData.department, 
          section: formData.section 
        };
      } else {
        updateObj = { [field]: formData[field] };
      }

      await update(ref(db, `users/${user.uid}`), updateObj);
      setEditing(prev => ({ ...prev, [field]: false }));
      alert("Updated successfully!");
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="settings-section-content animate-fade-in">
      <h2>Personal Info</h2>
      <div className="settings-card">
        
        {/* PHOTO SYNC */}
        <div className="profile-photo-row">
          <img src={formData.photoURL || "/default-avatar.png"} alt="Profile" className="settings-avatar" />
          <button className="sync-btn" onClick={async () => {
            const googleData = user.providerData.find(p => p.providerId === 'google.com');
            if (googleData?.photoURL) {
              await update(ref(db, `users/${user.uid}`), { photoURL: googleData.photoURL });
              alert("Photo Synced!");
            }
          }}><RiRefreshLine /> Sync Google Photo</button>
        </div>

        {/* NAME EDIT */}
        <div className="settings-row">
          <label><RiUserLine /> NAME</label>
          {!editing.name ? (
            <div className="input-group">
              <span className="display-text">{formData.displayName || "Not Set"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('name')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <input type="text" value={nameData.first} onChange={e => setNameData({...nameData, first: e.target.value})} placeholder="First" />
              <input type="text" value={nameData.last} onChange={e => setNameData({...nameData, last: e.target.value})} placeholder="Last" />
              <div className="action-btns">
                <button className="save-btn" onClick={() => handleSave('name')}><RiSave3Line /></button>
                <button className="cancel-btn" onClick={() => cancelEdit('name')}><RiCloseLine /></button>
              </div>
            </div>
          )}
        </div>

        {/* MOBILE NUMBER (RESTORED) */}
        <div className="settings-row">
          <label><RiPhoneLine /> MOBILE</label>
          {!editing.mobile ? (
            <div className="input-group">
              <span className="display-text">{formData.mobile ? `+${formData.mobile}` : "Add Mobile"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('mobile')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <PhoneInput
                country={'in'}
                value={formData.mobile}
                onChange={phone => setFormData({...formData, mobile: phone})}
                containerClass="phone-input-container"
                inputClass="phone-input-field"
              />
              <div className="action-btns">
                <button className="save-btn" onClick={() => handleSave('mobile')}><RiSave3Line /></button>
                <button className="cancel-btn" onClick={() => cancelEdit('mobile')}><RiCloseLine /></button>
              </div>
            </div>
          )}
        </div>

        {/* ACADEMIC HIERARCHY */}
        <div className="settings-row">
          <label><RiBuilding4Line /> ACADEMIC DETAILS</label>
          {!editing.academic ? (
            <div className="input-group">
              <span className="display-text">
                {formData.batch ? `${formData.batch} | ${formData.department} | Sec ${formData.section}` : "Not Assigned"}
              </span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('academic')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group hierarchy-stack">
              <select value={formData.batch} onChange={e => setFormData({...formData, batch: e.target.value, department: '', section: ''})}>
                <option value="">Select Batch</option>
                {Object.keys(hierarchy).map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <select disabled={!formData.batch} value={formData.department} onChange={e => setFormData({...formData, department: e.target.value, section: ''})}>
                <option value="">Select Dept</option>
                {formData.batch && hierarchy[formData.batch] && 
                  Object.keys(hierarchy[formData.batch]).filter(d => d !== 'initialized').map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <select disabled={!formData.department} value={formData.section} onChange={e => setFormData({...formData, section: e.target.value})}>
                <option value="">Select Section</option>
                {formData.batch && formData.department && hierarchy[formData.batch][formData.department]?.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div className="action-btns">
                <button className="save-btn" onClick={() => handleSave('academic')}><RiSave3Line /></button>
                <button className="cancel-btn" onClick={() => cancelEdit('academic')}><RiCloseLine /></button>
              </div>
            </div>
          )}
        </div>

        {/* REGISTER NO */}
        <div className="settings-row">
          <label><RiHashtag /> REGISTER NO</label>
          {!editing.registerNo ? (
            <div className="input-group">
              <span className="display-text">{formData.registerNo || "Add Register No"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('registerNo')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <input type="text" value={formData.registerNo} onChange={e => setFormData({...formData, registerNo: e.target.value})} />
              <button className="save-btn" onClick={() => handleSave('registerNo')}><RiSave3Line /></button>
              <button className="cancel-btn" onClick={() => cancelEdit('registerNo')}><RiCloseLine /></button>
            </div>
          )}
        </div>

        {/* DATE OF BIRTH */}
        <div className="settings-row">
          <label><RiCake2Line /> DATE OF BIRTH</label>
          {!editing.birthday ? (
            <div className="input-group">
              <span className="display-text">{formData.birthday || "Add Date of Birth"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('birthday')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <input type="date" value={formData.birthday} onChange={e => setFormData({...formData, birthday: e.target.value})} />
              <button className="save-btn" onClick={() => handleSave('birthday')}><RiSave3Line /></button>
              <button className="cancel-btn" onClick={() => cancelEdit('birthday')}><RiCloseLine /></button>
            </div>
          )}
        </div>

        {/* GENDER */}
        <div className="settings-row">
          <label><RiGenderlessLine /> GENDER</label>
          {!editing.gender ? (
            <div className="input-group">
              <span className="display-text">{formData.gender || "Add Gender"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('gender')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              <button className="save-btn" onClick={() => handleSave('gender')}><RiSave3Line /></button>
              <button className="cancel-btn" onClick={() => cancelEdit('gender')}><RiCloseLine /></button>
            </div>
          )}
        </div>

        {/* SOCIAL LINKS */}
        <div className="settings-row">
          <label><RiLinkedinBoxFill /> LINKEDIN</label>
          {!editing.linkedin ? (
            <div className="input-group">
              <span className="display-text">{formData.linkedin || "Add LinkedIn Profile"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('linkedin')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <input type="url" value={formData.linkedin} onChange={e => setFormData({...formData, linkedin: e.target.value})} placeholder="https://linkedin.com/in/..." />
              <button className="save-btn" onClick={() => handleSave('linkedin')}><RiSave3Line /></button>
              <button className="cancel-btn" onClick={() => cancelEdit('linkedin')}><RiCloseLine /></button>
            </div>
          )}
        </div>

        <div className="settings-row">
          <label><RiGithubFill /> GITHUB</label>
          {!editing.github ? (
            <div className="input-group">
              <span className="display-text">{formData.github || "Add Github Profile"}</span>
              <button className="edit-icon-btn" onClick={() => toggleEdit('github')}><RiEditLine /></button>
            </div>
          ) : (
            <div className="edit-mode-group">
              <input type="url" value={formData.github} onChange={e => setFormData({...formData, github: e.target.value})} placeholder="https://github.com/..." />
              <button className="save-btn" onClick={() => handleSave('github')}><RiSave3Line /></button>
              <button className="cancel-btn" onClick={() => cancelEdit('github')}><RiCloseLine /></button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default PersonalInfo;