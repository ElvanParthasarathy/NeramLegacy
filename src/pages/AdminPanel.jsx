import React, { useState } from 'react';
import { 
  RiListCheck, 
  RiUserSettingsLine, 
  RiAdminLine, 
  RiCalendarScheduleLine,
  RiCalendarEventLine, // Icon for Calendar Management
  RiDashboardLine 
} from 'react-icons/ri';

// Import sub-components
import StructureManager from './admins/StructureManager';
import UserManagement from './admins/UserManagement';
import ScheduleManager from './admins/ScheduleManager';
import CalendarManager from './admins/CalendarManager'; // New import

const AdminPanel = () => {
  // Local state to manage which "page" is visible
  const [activeModule, setActiveModule] = useState('structure');

  return (
    <div className="settings-page-wrapper admin-panel-wrapper">
      <header className="settings-header-main">
        <h1><RiAdminLine /> Portal Command Center</h1>
        <p>Manage academic hierarchy, student accounts, dynamic schedules, and batch calendars.</p>
      </header>

      <div className="settings-container-layout">
        {/* SIDEBAR: Navigation Menu */}
        <aside className="settings-nav-sidebar">
          <div className="sidebar-label">Management Modules</div>
          
          <button 
            className={`nav-pill ${activeModule === 'structure' ? 'active' : ''}`} 
            onClick={() => setActiveModule('structure')}
          >
            <RiListCheck /> Structure Manager
          </button>

          <button 
            className={`nav-pill ${activeModule === 'users' ? 'active' : ''}`} 
            onClick={() => setActiveModule('users')}
          >
            <RiUserSettingsLine /> User Management
          </button>

          <button 
            className={`nav-pill ${activeModule === 'schedules' ? 'active' : ''}`} 
            onClick={() => setActiveModule('schedules')}
          >
            <RiCalendarScheduleLine /> Schedule Manager
          </button>

          {/* NEW MODULE BUTTON: Calendar Management */}
          <button 
            className={`nav-pill ${activeModule === 'calendar' ? 'active' : ''}`} 
            onClick={() => setActiveModule('calendar')}
          >
            <RiCalendarEventLine /> Manage Calendar
          </button>
          
        </aside>

        {/* MAIN AREA: Dynamic Content */}
        <main className="settings-content-area admin-content-render">
          {activeModule === 'structure' && <StructureManager />}
          {activeModule === 'users' && <UserManagement />}
          {activeModule === 'schedules' && <ScheduleManager />}
          {activeModule === 'calendar' && <CalendarManager />}
        </main>
      </div>
    </div>
  );
};

export default AdminPanel;