import React, { useState, useEffect } from 'react';
import { db } from "../../firebase";
import { ref, onValue, set } from "firebase/database";
import { 
  RiCalendarScheduleLine, RiArrowRightSLine, RiArrowLeftSLine, 
  RiTeamLine, RiLayoutGridLine, RiSave3Line, RiBookOpenLine, 
  RiUserVoiceLine, RiAddLine, RiDeleteBin6Line, RiEditLine, 
  RiCloseLine, RiCheckLine, RiUserFollowLine 
} from 'react-icons/ri';

const ScheduleManager = () => {
  // --- PERSISTENCE LOGIC ---
  const [hierarchy, setHierarchy] = useState({});
  const [viewLevel, setViewLevel] = useState(sessionStorage.getItem('sm_viewLevel') || 'batches');
  const [path, setPath] = useState(JSON.parse(sessionStorage.getItem('sm_path')) || { batch: '', dept: '', sec: '' });
  const [activeTab, setActiveTab] = useState(sessionStorage.getItem('sm_tab') || 'courses');

  // Master Data State
  const [masterData, setMasterData] = useState({
    courses: [],
    counseling: { counselors: [], coordinators: {} },
    timetable: { Tuesday: Array(7).fill(""), Wednesday: Array(7).fill(""), Thursday: Array(7).fill(""), Friday: Array(7).fill(""), Saturday: Array(7).fill("") }
  });

  // Local Buffers
  const [timetableBuffer, setTimetableBuffer] = useState(null);
  const [isEditingTimetable, setIsEditingTimetable] = useState(false);
  const [newCourse, setNewCourse] = useState({ code: '', name: '', faculty: '', periods: '' });
  const [newCounselor, setNewCounselor] = useState("");

  // Editing States for Existing Items
  const [editingCourseIdx, setEditingCourseIdx] = useState(null);
  const [tempCourse, setTempCourse] = useState({});
  const [editingCounselorIdx, setEditingCounselorIdx] = useState(null);
  const [tempCounselor, setTempCounselor] = useState("");

  useEffect(() => {
    sessionStorage.setItem('sm_viewLevel', viewLevel);
    sessionStorage.setItem('sm_path', JSON.stringify(path));
    sessionStorage.setItem('sm_tab', activeTab);
  }, [viewLevel, path, activeTab]);

  useEffect(() => {
    onValue(ref(db, 'academic_hierarchy'), (snap) => setHierarchy(snap.val() || {}));
    if (viewLevel === 'editor' && path.sec) {
      fetchSchedule(path.batch, path.dept, path.sec);
    }
  }, []);

  const fetchSchedule = (batch, dept, sec) => {
    const scheduleRef = ref(db, `schedules/${batch}/${dept}/${sec}`);
    onValue(scheduleRef, (snap) => {
      const data = snap.val();
      const cleanData = {
        courses: data?.courses || [],
        counseling: {
          counselors: data?.counseling?.counselors || [],
          coordinators: data?.counseling?.coordinators || {}
        },
        timetable: data?.timetable || {
          Tuesday: Array(7).fill(""), Wednesday: Array(7).fill(""),
          Thursday: Array(7).fill(""), Friday: Array(7).fill(""), Saturday: Array(7).fill("")
        }
      };
      setMasterData(cleanData);
      if (!isEditingTimetable) setTimetableBuffer(cleanData.timetable);
    });
    setViewLevel('editor');
  };

  const syncToDB = async (updatedData) => {
    try {
      await set(ref(db, `schedules/${path.batch}/${path.dept}/${path.sec}`), updatedData);
      alert("Database Updated Successfully!");
    } catch (err) { alert("Sync Error: " + err.message); }
  };

  // --- TIMETABLE ACTIONS ---
  const startEditingTimetable = () => {
    setTimetableBuffer(JSON.parse(JSON.stringify(masterData.timetable)));
    setIsEditingTimetable(true);
  };

  const saveTimetableEdit = () => {
    syncToDB({ ...masterData, timetable: timetableBuffer });
    setIsEditingTimetable(false);
  };

  const updateBufferCell = (day, idx, val) => {
    setTimetableBuffer(prev => ({
      ...prev,
      [day]: prev[day].map((cell, i) => i === idx ? val : cell)
    }));
  };

  // --- COURSE ACTIONS ---
  const handleAddCourse = () => {
    if (!newCourse.code || !newCourse.name) return alert("Required fields missing");
    const updated = { ...masterData, courses: [...masterData.courses, newCourse] };
    syncToDB(updated);
    setNewCourse({ code: '', name: '', faculty: '', periods: '' });
  };

  const handleUpdateCourse = () => {
    const updatedCourses = [...masterData.courses];
    updatedCourses[editingCourseIdx] = tempCourse;
    syncToDB({ ...masterData, courses: updatedCourses });
    setEditingCourseIdx(null);
  };

  // --- COUNSELING ACTIONS ---
  const handleCoordUpdate = (role, val) => {
    setMasterData(prev => ({
      ...prev,
      counseling: { ...prev.counseling, coordinators: { ...prev.counseling.coordinators, [role]: val } }
    }));
  };

  const addCounselor = () => {
    if (!newCounselor) return;
    const updated = { 
      ...masterData, 
      counseling: { ...masterData.counseling, counselors: [...(masterData.counseling.counselors || []), newCounselor] } 
    };
    syncToDB(updated);
    setNewCounselor("");
  };

  const handleUpdateCounselor = () => {
    const updatedList = [...masterData.counseling.counselors];
    updatedList[editingCounselorIdx] = tempCounselor;
    syncToDB({ ...masterData, counseling: { ...masterData.counseling, counselors: updatedList } });
    setEditingCounselorIdx(null);
  };

  const removeCounselor = (index) => {
    const filtered = masterData.counseling.counselors.filter((_, i) => i !== index);
    syncToDB({ ...masterData, counseling: { ...masterData.counseling, counselors: filtered } });
  };

  return (
    <div className="admin-subpage animate-fade-in">
      <header className="explorer-header">
        <div className="breadcrumb-nav">
          <span className="crumb-btn" onClick={() => { setViewLevel('batches'); setPath({batch:'', dept:'', sec:''}); }}>Schedules</span>
          {path.batch && <><RiArrowRightSLine /> <span className="crumb-btn" onClick={() => setViewLevel('depts')}>{path.batch}</span></>}
          {path.dept && <><RiArrowRightSLine /> <span className="crumb-btn" onClick={() => setViewLevel('secs')}>{path.dept}</span></>}
          {path.sec && <><RiArrowRightSLine /> <span className="crumb-static">Sec {path.sec} Editor</span></>}
        </div>
      </header>

      {viewLevel !== 'editor' ? (
        <div className="explorer-content">
          {viewLevel === 'batches' && (
            <div className="explorer-grid">
              {Object.keys(hierarchy).sort().reverse().map(b => (
                <div key={b} className="explorer-card" onClick={() => { setPath({ ...path, batch: b }); setViewLevel('depts'); }}>
                  <RiTeamLine className="card-icon" />
                  <div className="card-info"><h3>Batch {b}</h3><p>Select Department</p></div>
                </div>
              ))}
            </div>
          )}
          {viewLevel === 'depts' && (
             <div className="explorer-grid">
                {Object.keys(hierarchy[path.batch] || {}).map(d => (
                <div key={d} className="explorer-card" onClick={() => { setPath({ ...path, dept: d }); setViewLevel('secs'); }}>
                    <RiLayoutGridLine className="card-icon" />
                    <div className="card-info"><h3>{d}</h3><p>Select Section</p></div>
                </div>
                ))}
            </div>
          )}
          {viewLevel === 'secs' && (
             <div className="explorer-grid">
                {Array.isArray(hierarchy[path.batch]?.[path.dept]) && hierarchy[path.batch][path.dept].map(s => (
                <div key={s} className="explorer-card" onClick={() => { setPath({ ...path, sec: s }); fetchSchedule(path.batch, path.dept, s); }}>
                    <div className="card-initial">{s}</div>
                    <div className="card-info"><h3>Section {s}</h3><p>Manage Data</p></div>
                </div>
                ))}
            </div>
          )}
        </div>
      ) : (
        <div className="schedule-editor-workspace">
          <nav className="editor-tabs">
            <button className={activeTab === 'courses' ? 'active' : ''} onClick={() => setActiveTab('courses')}><RiBookOpenLine /> Courses</button>
            <button className={activeTab === 'timetable' ? 'active' : ''} onClick={() => setActiveTab('timetable')}><RiCalendarScheduleLine /> Timetable</button>
            <button className={activeTab === 'counseling' ? 'active' : ''} onClick={() => setActiveTab('counseling')}><RiUserVoiceLine /> Counseling</button>
          </nav>

          <div className="tab-content-area">
            {/* --- TAB: TIMETABLE --- */}
            {activeTab === 'timetable' && (
              <div className="timetable-builder">
                <div className="timetable-controls settings-card">
                  <p className="hint-text"><b>Tip:</b> Click an arrow to select or <b>type manually</b> for Lab periods (e.g., Code1 / Code2).</p>
                  {!isEditingTimetable ? (
                    <button className="btn-edit-mode" onClick={startEditingTimetable}><RiEditLine /> Edit Timetable</button>
                  ) : (
                    <div className="edit-actions">
                      <button className="btn-cancel" onClick={() => setIsEditingTimetable(false)}><RiCloseLine /> Cancel</button>
                      <button className="btn-save-master" onClick={saveTimetableEdit}><RiSave3Line /> Update Timetable</button>
                    </div>
                  )}
                </div>
                <datalist id="course-list">
                    {masterData.courses?.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                    <option value="Library" /><option value="Sports" /><option value="Placement" />
                </datalist>
                <table className={`admin-timetable ${isEditingTimetable ? 'editing-active' : ''}`}>
                  <thead><tr><th>Day</th>{[1,2,3,4,5,6,7].map(n => <th key={n}>P{n}</th>)}</tr></thead>
                  <tbody>
                    {['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                      <tr key={day}>
                        <td className="day-label">{day}</td>
                        {[0,1,2,3,4,5,6].map(idx => (
                          <td key={idx}>
                            {isEditingTimetable ? (
                              <input list="course-list" value={timetableBuffer?.[day]?.[idx] || ""} onChange={(e) => updateBufferCell(day, idx, e.target.value)} className="timetable-combo-input" />
                            ) : (
                              <span className="cell-static-text">{masterData.timetable?.[day]?.[idx] || "-"}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* --- TAB: COURSES (WITH FULL INLINE EDIT) --- */}
            {activeTab === 'courses' && (
              <div className="course-manager">
                <div className="add-item-bar settings-card">
                    <input placeholder="Code" value={newCourse.code} onChange={e => setNewCourse({...newCourse, code: e.target.value})} />
                    <input placeholder="Name" value={newCourse.name} onChange={e => setNewCourse({...newCourse, name: e.target.value})} />
                    <input placeholder="Faculty" value={newCourse.faculty} onChange={e => setNewCourse({...newCourse, faculty: e.target.value})} />
                    <input type="number" placeholder="Prds" value={newCourse.periods} onChange={e => setNewCourse({...newCourse, periods: e.target.value})} />
                    <button className="btn-add" onClick={handleAddCourse}><RiAddLine /> Add</button>
                </div>
                <div className="items-list">
                    {masterData.courses?.map((c, i) => (
                        <div key={i} className="list-item-card">
                            {editingCourseIdx === i ? (
                              <div className="inline-edit-row">
                                <input value={tempCourse.code} onChange={e => setTempCourse({...tempCourse, code: e.target.value})} placeholder="Code" />
                                <input value={tempCourse.name} onChange={e => setTempCourse({...tempCourse, name: e.target.value})} placeholder="Name" />
                                <input value={tempCourse.faculty} onChange={e => setTempCourse({...tempCourse, faculty: e.target.value})} placeholder="Faculty" />
                                <input type="number" value={tempCourse.periods} onChange={e => setTempCourse({...tempCourse, periods: e.target.value})} placeholder="Prds" style={{ width: '60px' }} />
                                <div className="edit-btn-group">
                                  <button onClick={handleUpdateCourse} className="btn-save-mini"><RiCheckLine /></button>
                                  <button onClick={() => setEditingCourseIdx(null)} className="btn-cancel-mini"><RiCloseLine /></button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="item-main">
                                  <strong>{c.code}</strong> - {c.name} 
                                  <span>{c.faculty} ({c.periods} Periods)</span>
                                </div>
                                <div className="item-actions">
                                  <RiEditLine className="icon-edit" onClick={() => { setEditingCourseIdx(i); setTempCourse(c); }} />
                                  <RiDeleteBin6Line className="icon-del" onClick={() => syncToDB({...masterData, courses: masterData.courses.filter((_, idx) => idx !== i)})} />
                                </div>
                              </>
                            )}
                        </div>
                    ))}
                </div>
              </div>
            )}

            {/* --- TAB: COUNSELING --- */}
            {activeTab === 'counseling' && (
              <div className="counseling-manager-grid">
                <div className="settings-card">
                  <h3>Coordinators</h3>
                  {['Class Advisor', 'Year Coordinator', 'Chairperson'].map(role => (
                    <div className="field-group-horizontal" key={role}>
                      <label>{role}</label>
                      <div className="input-group">
                        <input value={masterData.counseling?.coordinators?.[role] || ""} onChange={(e) => handleCoordUpdate(role, e.target.value)} />
                        <button className="btn-save-mini" onClick={() => syncToDB(masterData)}><RiCheckLine /></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="settings-card">
                  <h3>Counselors List</h3>
                  <div className="add-counselor-box">
                    <input placeholder="Name..." value={newCounselor} onChange={e => setNewCounselor(e.target.value)} />
                    <button onClick={addCounselor}><RiAddLine /></button>
                  </div>
                  <div className="counselor-pills">
                    {masterData.counseling?.counselors?.map((name, i) => (
                      <div key={i} className={`counselor-pill ${editingCounselorIdx === i ? 'is-editing' : ''}`}>
                        {editingCounselorIdx === i ? (
                          <>
                            <input value={tempCounselor} onChange={e => setTempCounselor(e.target.value)} autoFocus />
                            <RiCheckLine onClick={handleUpdateCounselor} className="pill-action-icon save" />
                            <RiCloseLine onClick={() => setEditingCounselorIdx(null)} className="pill-action-icon cancel" />
                          </>
                        ) : (
                          <>
                            <span>{name}</span>
                            <RiEditLine onClick={() => { setEditingCounselorIdx(i); setTempCounselor(name); }} className="pill-action-icon edit" />
                            <RiCloseLine onClick={() => removeCounselor(i)} className="pill-action-icon del" />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleManager;