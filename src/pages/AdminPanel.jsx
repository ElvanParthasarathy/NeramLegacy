import React from 'react';
import { useSearchParams } from 'react-router-dom'; // Use search params for history
import { 
  RiListCheck, 
  RiUserSettingsLine, 
  RiAdminLine, 
  RiCalendarScheduleLine,
  RiCalendarEventLine,
  RiTrophyLine,
  RiShieldUserLine // Added icon for Admin Roles
} from 'react-icons/ri';

// Import sub-components
import StructureManager from './admins/StructureManager';
import UserManagement from './admins/UserManagement';
import ScheduleManager from './admins/ScheduleManager';
import CalendarManager from './admins/CalendarManager';
import ExamManager from './admins/ExamManager';
import AdminRoleManager from './admins/AdminRoleManager'; // Import the orphan component

const AdminPanel = () => {
  // --- HISTORY LOGIC: Sync state with URL (?mod=...) ---
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Default to 'structure' if no module is specified in the URL
  const activeModule = searchParams.get('mod') || 'structure';

  const handleModuleChange = (newMod) => {
    // This updates the URL and adds a new entry to the browser's history stack
    setSearchParams({ mod: newMod });
  };

  return (
    <div className="settings-page-wrapper admin-panel-wrapper">
      <header className="settings-header-main animate-fade-in">
        <h1><RiAdminLine /> Portal Command Center</h1>
        <p>Manage academic hierarchy, student accounts, schedules, and exam timetables.</p>
      </header>

      <div className="settings-container-layout">
        <aside className="settings-nav-sidebar">
          <div className="sidebar-label">Academic Setup</div>
          
          <button 
            className={`nav-pill ${activeModule === 'structure' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('structure')}
          >
            <RiListCheck /> Structure Manager
          </button>

          <button 
            className={`nav-pill ${activeModule === 'users' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('users')}
          >
            <RiUserSettingsLine /> User Management
          </button>

          {/* New Tab for Admin Assignment */}
          <button 
            className={`nav-pill ${activeModule === 'roles' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('roles')}
          >
            <RiShieldUserLine /> Admin Roles
          </button>

          <div className="sidebar-label" style={{marginTop: '20px'}}>Planning & Sync</div>

          <button 
            className={`nav-pill ${activeModule === 'schedules' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('schedules')}
          >
            <RiCalendarScheduleLine /> Schedule Manager
          </button>

          <button 
            className={`nav-pill ${activeModule === 'exams' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('exams')}
          >
            <RiTrophyLine /> Exam Management
          </button>

          <button 
            className={`nav-pill ${activeModule === 'calendar' ? 'active' : ''}`} 
            onClick={() => handleModuleChange('calendar')}
          >
            <RiCalendarEventLine /> Manage Calendar
          </button>
        </aside>

        <main className="settings-content-area admin-content-render">
          {activeModule === 'structure' && <StructureManager />}
          {activeModule === 'users' && <UserManagement />}
          {activeModule === 'roles' && <AdminRoleManager />} 
          {activeModule === 'schedules' && <ScheduleManager />}
          {activeModule === 'exams' && <ExamManager />}
          {activeModule === 'calendar' && <CalendarManager />}
        </main>
      </div>
    </div>
  );
};

export default AdminPanel;