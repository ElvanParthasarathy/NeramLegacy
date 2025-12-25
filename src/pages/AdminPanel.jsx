import React, { useState } from 'react';
import { 
  RiListCheck, 
  RiUserSettingsLine, 
  RiAdminLine, 
  RiCalendarScheduleLine,
  RiCalendarEventLine,
  RiTrophyLine, // Icon for Exam Management
  RiDashboardLine 
} from 'react-icons/ri';

// Import sub-components
import StructureManager from './admins/StructureManager';
import UserManagement from './admins/UserManagement';
import ScheduleManager from './admins/ScheduleManager';
import CalendarManager from './admins/CalendarManager';
import ExamManager from './admins/ExamManager'; // New Component

const AdminPanel = () => {
  // Local state to manage which "page" is visible
  // Set default to 'structure' or 'dashboard'
  const [activeModule, setActiveModule] = useState('structure');

  return (
    <div className="settings-page-wrapper admin-panel-wrapper">
      <header className="settings-header-main animate-fade-in">
        <h1><RiAdminLine /> Portal Command Center</h1>
        <p>Manage academic hierarchy, student accounts, schedules, and exam timetables.</p>
      </header>

      <div className="settings-container-layout">
        {/* SIDEBAR: Navigation Menu */}
        <aside className="settings-nav-sidebar">
          <div className="sidebar-label">Academic Setup</div>
          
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

          <div className="sidebar-label" style={{marginTop: '20px'}}>Planning & Sync</div>

          <button 
            className={`nav-pill ${activeModule === 'schedules' ? 'active' : ''}`} 
            onClick={() => setActiveModule('schedules')}
          >
            <RiCalendarScheduleLine /> Schedule Manager
          </button>

          {/* NEW MODULE BUTTON: Exam Management */}
          <button 
            className={`nav-pill ${activeModule === 'exams' ? 'active' : ''}`} 
            onClick={() => setActiveModule('exams')}
          >
            <RiTrophyLine /> Exam Management
          </button>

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
          {activeModule === 'exams' && <ExamManager />}
          {activeModule === 'calendar' && <CalendarManager />}
        </main>
      </div>
    </div>
  );
};

export default AdminPanel;