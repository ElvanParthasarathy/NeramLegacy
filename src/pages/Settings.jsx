import React from 'react';
import { useSearchParams } from 'react-router-dom'; // Added for history management
import PersonalInfo from './settings/PersonalInfo';
import Security from './settings/Security';
import UserDirectory from './settings/UserDirectory'; 
import ThemeToggle from '../components/ThemeToggle'; // <--- 1. Import the Dark Mode Toggle
import { RiUserLine, RiShieldKeyholeLine, RiGroupLine } from 'react-icons/ri';

const Settings = () => {
  // --- HISTORY LOGIC: Sync tab state with URL (?tab=...) ---
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Default to 'personal' if no tab is specified in the URL
  const activeTab = searchParams.get('tab') || 'personal';

  const handleTabChange = (newTab) => {
    // This updates the URL and creates a history entry
    setSearchParams({ tab: newTab });
  };

  return (
    <div className="settings-page-wrapper">
      {/* 2. Add the component here. 
          It has 'position: fixed' so it will float in the top-right corner. */}
      <ThemeToggle />

      <div className="settings-header-main">
        <h1>Account Settings</h1>
        <p>Manage your profile, security, and view the community.</p>
      </div>

      <div className="settings-container-layout">
        <aside className="settings-nav-sidebar">
          <button 
            className={`nav-pill ${activeTab === 'personal' ? 'active' : ''}`} 
            onClick={() => handleTabChange('personal')}
          >
            <RiUserLine /> Personal Info
          </button>
          
          <button 
            className={`nav-pill ${activeTab === 'security' ? 'active' : ''}`} 
            onClick={() => handleTabChange('security')}
          >
            <RiShieldKeyholeLine /> Security
          </button>

          <button 
            className={`nav-pill ${activeTab === 'directory' ? 'active' : ''}`} 
            onClick={() => handleTabChange('directory')}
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