import React, { useState, useEffect } from 'react';
import { db } from "../../firebase";
import { ref, onValue, set } from "firebase/database";
import { 
  RiTrophyLine, RiArrowRightSLine, RiTeamLine, RiLayoutGridLine, 
  RiSave3Line, RiAddLine, RiDeleteBin6Line, RiInformationLine, RiBookOpenLine, RiEyeLine, RiEditLine, RiCloseLine 
} from 'react-icons/ri';

const PORTION_DEFAULTS = {
  'CT1': 'Unit 1',
  'IA1': 'Unit 1 & 2',
  'CT2': 'Unit 3',
  'IA2': 'Unit 2 & 3',
  'Model': 'Full Syllabus',
  'Practical': 'All Experiments',
  'Semester': 'Full Syllabus'
};

const ExamManager = () => {
  const [hierarchy, setHierarchy] = useState({});
  const [viewLevel, setViewLevel] = useState(sessionStorage.getItem('em_viewLevel') || 'batches');
  const [path, setPath] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('em_path')) || { batch: '', dept: '', sec: '' }; }
    catch (e) { return { batch: '', dept: '', sec: '' }; }
  });

  const [masterData, setMasterData] = useState({ courses: [], exams: [] });
  const [newExam, setNewExam] = useState({ type: 'CT1', title: '', startDate: '', endDate: '', subjects: [] });

  // Edit States
  const [editingExamId, setEditingExamId] = useState(null);
  const [editBuffer, setEditBuffer] = useState(null);

  useEffect(() => {
    sessionStorage.setItem('em_viewLevel', viewLevel);
    sessionStorage.setItem('em_path', JSON.stringify(path));
  }, [viewLevel, path]);

  useEffect(() => {
    const unsub = onValue(ref(db, 'academic_hierarchy'), (snap) => setHierarchy(snap.val() || {}));
    if (viewLevel === 'editor' && path.sec) fetchExamData(path.batch, path.dept, path.sec);
    return () => unsub();
  }, []);

  const fetchExamData = (batch, dept, sec) => {
    if (!batch || !dept || !sec) return;
    onValue(ref(db, `schedules/${batch}/${dept}/${sec}`), (snap) => {
      const data = snap.val() || {};
      setMasterData({ courses: data.courses || [], exams: data.exams || [] });
    });
    setViewLevel('editor');
  };

  const getSubjectName = (code) => {
    return masterData.courses.find(c => c.code === code)?.name || "Unknown Subject";
  };

  const syncExamsToDB = async (updatedExams) => {
    try {
      await set(ref(db, `schedules/${path.batch}/${path.dept}/${path.sec}/exams`), updatedExams);
      alert("Database Updated!");
    } catch (err) { alert(err.message); }
  };

  // --- EDIT LOGIC WITH MIGRATION ---
  const startEditing = (ex) => {
    // Migration: If old data has "time" instead of "startTime/endTime", fix it here
    const migratedSubjects = (ex.subjects || []).map(s => ({
      ...s,
      startTime: s.startTime || (s.time ? s.time.split('-')[0].trim() : '08:30'),
      endTime: s.endTime || (s.time ? s.time.split('-')[1].trim() : '11:30'),
      portion: s.portion || PORTION_DEFAULTS[ex.type] || 'Full Syllabus'
    }));

    setEditBuffer({ ...ex, subjects: migratedSubjects });
    setEditingExamId(ex.id);
  };

  const saveEdit = () => {
    if (!editBuffer) return;
    const updatedList = masterData.exams.map(e => e.id === editingExamId ? editBuffer : e);
    syncExamsToDB(updatedList);
    setEditingExamId(null);
    setEditBuffer(null);
  };

  const handlePublish = () => {
    if (!newExam.title || newExam.subjects.length === 0) return alert("Fill details first");
    const updated = [...(masterData.exams || []), { ...newExam, id: Date.now() }];
    syncExamsToDB(updated);
    setNewExam({ type: 'CT1', title: '', startDate: '', endDate: '', subjects: [] });
  };

  return (
    <div className="admin-subpage animate-fade-in">
      <header className="explorer-header">
        <div className="breadcrumb-nav">
          <span className="crumb-btn" onClick={() => { setViewLevel('batches'); setPath({batch:'', dept:'', sec:''}); }}>Exams</span>
          {path.batch && <><RiArrowRightSLine /> <span className="crumb-btn" onClick={() => setViewLevel('depts')}>{path.batch}</span></>}
          {path.dept && <><RiArrowRightSLine /> <span className="crumb-btn" onClick={() => setViewLevel('secs')}>{path.dept}</span></>}
          {path.sec && <><RiArrowRightSLine /> <span className="crumb-static">Sec {path.sec}</span></>}
        </div>
      </header>

      {viewLevel !== 'editor' ? (
        <div className="explorer-content">
          {viewLevel === 'batches' && Object.keys(hierarchy || {}).sort().reverse().map(b => (
            <div key={b} className="explorer-card" onClick={() => { setPath({ ...path, batch: b }); setViewLevel('depts'); }}>
              <RiTeamLine className="card-icon" /> <div className="card-info"><h3>Batch {b}</h3><p>Manage Exams</p></div>
            </div>
          ))}
          {viewLevel === 'depts' && path.batch && Object.keys(hierarchy[path.batch] || {}).filter(k => k !== 'initialized').map(d => (
            <div key={d} className="explorer-card" onClick={() => { setPath({ ...path, dept: d }); setViewLevel('secs'); }}>
              <RiLayoutGridLine className="card-icon" /> <div className="card-info"><h3>{d}</h3><p>Select Section</p></div>
            </div>
          ))}
          {viewLevel === 'secs' && path.batch && path.dept && hierarchy[path.batch]?.[path.dept]?.map(s => (
            <div key={s} className="explorer-card" onClick={() => { const p = { ...path, sec: s }; setPath(p); fetchExamData(p.batch, p.dept, s); }}>
              <div className="card-initial">{s}</div> <div className="card-info"><h3>Section {s}</h3><p>Manage Exams</p></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="exam-editor-workspace">
          
          {/* 1. CREATOR SECTION */}
          {!editingExamId && (
            <div className="settings-card exam-creator-card">
              <h2 className="editor-title"><RiTrophyLine /> Create New Timetable</h2>
              <div className="exam-config-grid">
                <div className="field">
                    <label>Exam Type</label>
                    <select value={newExam.type} onChange={e => setNewExam({...newExam, type: e.target.value})}>
                        {Object.keys(PORTION_DEFAULTS).map(k => <option key={k} value={k}>{k}</option>)}
                    </select>
                </div>
                <div className="field"><label>Title</label><input value={newExam.title} onChange={e => setNewExam({...newExam, title: e.target.value})} placeholder="e.g. IA-1 Oct" /></div>
                <div className="field"><label>Show From</label><input type="date" value={newExam.startDate} onChange={e => setNewExam({...newExam, startDate: e.target.value})} /></div>
                <div className="field"><label>Show Until</label><input type="date" value={newExam.endDate} onChange={e => setNewExam({...newExam, endDate: e.target.value})} /></div>
              </div>

              <div className="subject-mapping-section">
                {newExam.subjects.map((sub, idx) => (
                  <div key={idx} className="exam-subject-row professional">
                    <div className="input-group-vertical"><label>Date</label><input type="date" value={sub.date} onChange={e => { let s = [...newExam.subjects]; s[idx].date = e.target.value; setNewExam({...newExam, subjects: s}); }} /></div>
                    <div className="input-group-vertical" style={{flex: 2}}>
                      <label>Subject</label>
                      <select value={sub.code} onChange={e => { let s = [...newExam.subjects]; s[idx].code = e.target.value; setNewExam({...newExam, subjects: s}); }}>
                        <option value="">Select Course</option>
                        {masterData.courses.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
                      </select>
                    </div>
                    <div className="input-group-vertical"><label>Start</label><input type="time" value={sub.startTime} onChange={e => { let s = [...newExam.subjects]; s[idx].startTime = e.target.value; setNewExam({...newExam, subjects: s}); }} /></div>
                    <div className="input-group-vertical"><label>End</label><input type="time" value={sub.endTime} onChange={e => { let s = [...newExam.subjects]; s[idx].endTime = e.target.value; setNewExam({...newExam, subjects: s}); }} /></div>
                    <button className="btn-del-mini" style={{marginTop:'20px'}} onClick={() => setNewExam({...newExam, subjects: newExam.subjects.filter((_, i) => i !== idx)})}><RiDeleteBin6Line /></button>
                  </div>
                ))}
                <button className="btn-add-line" onClick={() => setNewExam({...newExam, subjects: [...newExam.subjects, {date: '', code: '', startTime: '08:30', endTime: '11:30', portion: PORTION_DEFAULTS[newExam.type]}]})}><RiAddLine /> Add Subject Day</button>
                <button className="btn-save-master" onClick={handlePublish} style={{width:'100%', marginTop:'15px'}}>Publish New Exam</button>
              </div>
            </div>
          )}

          {/* 2. PUBLISHED & EDITABLE SECTION */}
          <div className="published-exams-section">
             <h3 className="section-divider-title">Active Timetables</h3>
             {masterData.exams?.map(ex => {
               const isEditing = editingExamId === ex.id;
               const currentData = isEditing ? editBuffer : ex;

               return (
                 <div key={ex.id} className={`settings-card published-exam-card ${isEditing ? 'editing-active' : ''}`}>
                    <header className="published-header">
                      {isEditing ? (
                        <div className="edit-meta-inputs">
                          <input className="edit-title-input" value={currentData.title} onChange={e => setEditBuffer({...editBuffer, title: e.target.value})} />
                          <div className="date-group">
                             <label>Range:</label> <input type="date" value={currentData.startDate} onChange={e => setEditBuffer({...editBuffer, startDate: e.target.value})} />
                             <span>to</span> <input type="date" value={currentData.endDate} onChange={e => setEditBuffer({...editBuffer, endDate: e.target.value})} />
                          </div>
                        </div>
                      ) : (
                        <div className="pub-title-group">
                          <RiTrophyLine className="icon-main" />
                          <div>
                            <h3>{ex.title} <span>({ex.type})</span></h3>
                            <p>Visible: {ex.startDate} to {ex.endDate}</p>
                          </div>
                        </div>
                      )}
                      
                      <div className="header-actions">
                        {isEditing ? (
                          <>
                            <button className="btn-save-mini" onClick={saveEdit}><RiSave3Line /> Save</button>
                            <button className="btn-cancel-mini" onClick={() => { setEditingExamId(null); setEditBuffer(null); }}><RiCloseLine /> Cancel</button>
                          </>
                        ) : (
                          <>
                            <button className="btn-edit-mini" onClick={() => startEditing(ex)}><RiEditLine /> Edit</button>
                            <button className="btn-del-mini" onClick={() => { if(window.confirm("Delete entire timetable?")) syncExamsToDB(masterData.exams.filter(e => e.id !== ex.id)); }}><RiDeleteBin6Line /></button>
                          </>
                        )}
                      </div>
                    </header>
                    
                    <table className="preview-table published-style">
                      <thead><tr><th>Date</th><th>Subject</th><th>Time</th><th>Portion</th>{isEditing && <th>Action</th>}</tr></thead>
                      <tbody>
                        {(currentData.subjects || []).map((s, i) => (
                          <tr key={i}>
                            {isEditing ? (
                              <>
                                <td><input type="date" className="table-input" value={s.date} onChange={e => { let subs = [...editBuffer.subjects]; subs[i].date = e.target.value; setEditBuffer({...editBuffer, subjects: subs}); }} /></td>
                                <td>
                                  <select className="table-input" value={s.code} onChange={e => { let subs = [...editBuffer.subjects]; subs[i].code = e.target.value; setEditBuffer({...editBuffer, subjects: subs}); }}>
                                    <option value="">Select</option>
                                    {masterData.courses.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                                  </select>
                                </td>
                                <td>
                                  <div className="time-edit-cell">
                                    <input type="time" value={s.startTime} onChange={e => { let subs = [...editBuffer.subjects]; subs[i].startTime = e.target.value; setEditBuffer({...editBuffer, subjects: subs}); }} />
                                    <input type="time" value={s.endTime} onChange={e => { let subs = [...editBuffer.subjects]; subs[i].endTime = e.target.value; setEditBuffer({...editBuffer, subjects: subs}); }} />
                                  </div>
                                </td>
                                <td>
                                  <select className="table-input" value={s.portion} onChange={e => { let subs = [...editBuffer.subjects]; subs[i].portion = e.target.value; setEditBuffer({...editBuffer, subjects: subs}); }}>
                                    {Object.values(PORTION_DEFAULTS).map(p => <option key={p} value={p}>{p}</option>)}
                                  </select>
                                </td>
                                <td><button className="btn-del-mini" onClick={() => { let subs = editBuffer.subjects.filter((_, idx) => idx !== i); setEditBuffer({...editBuffer, subjects: subs}); }}><RiDeleteBin6Line /></button></td>
                              </>
                            ) : (
                              <>
                                <td>{s.date}</td>
                                <td style={{textAlign: 'left'}}><strong>{s.code}</strong>: {getSubjectName(s.code)}</td>
                                <td>{s.startTime} - {s.endTime}</td>
                                <td><span className="portion-badge">{s.portion}</span></td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {isEditing && <button className="btn-add-line" onClick={() => setEditBuffer({...editBuffer, subjects: [...editBuffer.subjects, {date:'', code:'', startTime:'08:30', endTime:'11:30', portion: PORTION_DEFAULTS[editBuffer.type]}]})}><RiAddLine /> Add Subject Day</button>}
                 </div>
               );
             })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamManager;