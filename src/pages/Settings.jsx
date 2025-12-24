import React, { useState } from 'react';
import PersonalInfo from './settings/PersonalInfo';
import Security from './settings/Security';
import UserDirectory from './settings/UserDirectory'; // Import the new page
import { RiUserLine, RiShieldKeyholeLine, RiGroupLine } from 'react-icons/ri';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('personal');

  return (
    <div className="settings-page-wrapper">
      <div className="settings-header-main">
        <h1>Account Settings</h1>
        <p>Manage your profile, security, and view the community.</p>
      </div>

      <div className="settings-container-layout">
        <aside className="settings-nav-sidebar">
          <button 
            className={`nav-pill ${activeTab === 'personal' ? 'active' : ''}`} 
            onClick={() => setActiveTab('personal')}
          >
            <RiUserLine /> Personal Info
          </button>
          
          <button 
            className={`nav-pill ${activeTab === 'security' ? 'active' : ''}`} 
            onClick={() => setActiveTab('security')}
          >
            <RiShieldKeyholeLine /> Security
          </button>

          {/* NEW BUTTON: User Directory */}
          <button 
            className={`nav-pill ${activeTab === 'directory' ? 'active' : ''}`} 
            onClick={() => setActiveTab('directory')}
          >
            <RiGroupLine /> User Directory
          </button>
        </aside>

        <main className="settings-content-area">
          {activeTab === 'personal' && <PersonalInfo />}
          {activeTab === 'security' && <Security />}
          {activeTab === 'directory' && <UserDirectory />}
        </main>
      </div>
    </div>
  );
};

export default Settings;