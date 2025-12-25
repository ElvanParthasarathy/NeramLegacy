import React, { useState, useEffect, forwardRef } from "react";
import { db, auth } from "../firebase"; 
import { ref, update, onValue } from "firebase/database";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { 
  RiTrophyLine, 
  RiTimeLine, 
  RiFilePaperLine, 
  RiInformationLine 
} from 'react-icons/ri';

const daysOrder = ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CustomCalendarButton = forwardRef(({ onClick }, ref) => (
  <button className="round-calendar-btn" onClick={onClick} ref={ref} type="button">
    <i className="ri-calendar-event-fill"></i>
  </button>
));

const Home = ({ liveData = {}, generalUpdate = "", isAdmin }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dayOrder, setDayOrder] = useState("");
  
  const [allCalendar, setAllCalendar] = useState([]); 
  const [todayEvents, setTodayEvents] = useState([]);
  
  const [userProfile, setUserProfile] = useState({ batch: "", department: "", section: "" });
  const [masterData, setMasterData] = useState({ courses: [], timetable: {}, exams: [] });
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  // ADDED: Exam Logic States
  const [activeExamPeriod, setActiveExamPeriod] = useState(null);
  const [activeExamToday, setActiveExamToday] = useState(null);

  // EDITING STATES
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [tempNote, setTempNote] = useState("");
  const [isEditingGeneral, setIsEditingGeneral] = useState(false);
  const [tempGeneral, setTempGeneral] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const formatDate = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const todayStr = formatDate(currentDate);
  const todayNote = liveData[todayStr]?.note || "No special updates for today.";

  const getSubjectName = (code) => {
    return masterData.courses?.find(c => c.code === code)?.name || "General Subject";
  };

  // --- STEP 1: FETCH DATA ---
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const userRef = ref(db, `users/${user.uid}`);
    onValue(userRef, (userSnap) => {
      const profile = userSnap.val() || {};
      const userBatch = profile.batch; 

      setUserProfile({
        batch: userBatch || "Not Set",
        department: profile.department || "Not Set",
        section: profile.section || "Not Set"
      });

      if (userBatch) {
        onValue(ref(db, `calendars/${userBatch}/events`), (calSnap) => {
          if (calSnap.exists()) {
            const data = calSnap.val();
            setAllCalendar(Array.isArray(data) ? data : Object.values(data));
          }
        });

        if (profile.department && profile.section) {
          const schedulePath = `schedules/${userBatch}/${profile.department}/${profile.section}`;
          onValue(ref(db, schedulePath), (scheduleSnap) => {
            if (scheduleSnap.exists()) setMasterData(scheduleSnap.val());
            setLoadingSchedule(false);
          });
        }
      } else {
        setLoadingSchedule(false);
      }
    });
  }, []);

  // --- STEP 2: LOGIC RESOLUTION ---
  useEffect(() => {
    const events = allCalendar.filter((e) => e.date === todayStr);
    setTodayEvents(events);

    // Exam Resolution
    const currentPeriod = masterData.exams?.find(ex => todayStr >= ex.startDate && todayStr <= ex.endDate);
    setActiveExamPeriod(currentPeriod || null);

    if (currentPeriod) {
      const subToday = currentPeriod.subjects?.find(s => s.date === todayStr);
      setActiveExamToday(subToday ? { ...currentPeriod, todaySub: subToday } : null);
    } else {
      setActiveExamToday(null);
    }

    // Day Order Resolution
    let resolvedOrder = "";
    const weekdayName = currentDate.toLocaleDateString('en-US', { weekday: 'long' });
    const hasHoliday = events.some(e => e.title.toLowerCase().includes("holiday"));
    const orderEvent = events.find(e => e.title.toLowerCase().includes("order"));

    if (hasHoliday) {
      resolvedOrder = "";
    } else if (orderEvent) {
      const orders = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      resolvedOrder = orders.find(day => orderEvent.title.includes(day)) || "";
    } else {
      resolvedOrder = (weekdayName === "Sunday") ? "" : weekdayName;
    }
    
    setDayOrder(resolvedOrder);
  }, [currentDate, allCalendar, todayStr, masterData.exams]);

  const handleSaveNote = async () => {
    setIsSaving(true);
    try {
      await update(ref(db, `updates/${todayStr}`), { note: tempNote });
      setIsEditingNote(false);
    } catch (error) { console.error(error); } 
    finally { setIsSaving(false); }
  };

  const handleSaveGeneral = async () => {
    setIsSaving(true);
    try {
      await update(ref(db, `general_updates`), { text: tempGeneral });
      setIsEditingGeneral(false);
    } catch (error) { console.error(error); } 
    finally { setIsSaving(false); }
  };

  const getPeriodDetails = (code) => {
    if (!code || !masterData.courses) return { name: code, faculty: "", code };
    const pureCode = code.split(" ")[0].trim();
    return masterData.courses.find((c) => c.code === pureCode) || { name: code, faculty: "", code };
  };

  return (
    <div className="home-view">
      <div className="home-container">
        
        <header className="page-header">
          <h1 className="page-title">Home Dashboard</h1>
          {isAdmin && <span className="admin-status-badge">Admin Mode</span>}
        </header>

        <section className="date-section">
          <label className="input-label">Select Date</label>
          <div className="date-input-group">
            <input type="text" className="date-display" readOnly value={currentDate.toLocaleDateString('en-GB', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' })} />
            <div className="date-picker-trigger">
              <DatePicker selected={currentDate} onChange={(date) => setCurrentDate(date)} customInput={<CustomCalendarButton />} popperPlacement="bottom-end" />
            </div>
          </div>
        </section>

        {/* CALENDAR SECTION - Hide if batch not set */}
        {userProfile.batch !== "Not Set" && (
            <section className="calendar-section">
                <h2 className="section-title">Academic Calendar</h2>
                <div className="calendar-content" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {todayEvents.length > 0 ? (
                        todayEvents.map((ev, i) => (
                        <div key={i} className="home-event-pill" style={{ borderLeft: '4px solid var(--accent)', paddingLeft: '12px' }}>
                            <p className="calendar-text" style={{ marginBottom: '2px' }}><strong>{ev.title}</strong></p>
                            <p style={{ fontSize: '0.85rem', opacity: 0.7 }}>{ev.fullTime}</p>
                        </div>
                        ))
                    ) : (
                        <p className="calendar-text">Regular Working Day</p>
                    )}
                </div>
            </section>
        )}

        {/* TIMETABLE SECTION - WITH HIDE-IF-EMPTY LOGIC */}
        {(activeExamToday || (dayOrder && masterData.timetable && masterData.timetable[dayOrder]) || (activeExamPeriod && !activeExamPeriod.type.includes('CT'))) && (
            <section className="timetable-section">
                <h2 className="section-title">Today's Schedule ({dayOrder || "No Classes"})</h2>
                
                {loadingSchedule ? (
                    <div className="loading-small">Syncing...</div>
                ) : (
                    <>
                        {/* 1. Exam Card (If Paper Today) */}
                        {activeExamToday && (
                            <div className={`exam-mini-card ${activeExamToday.type.includes('CT') ? 'cycle' : 'major'}`} style={{ marginBottom: '20px' }}>
                                <div className="exam-tag">TODAY'S EXAM</div>
                                <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
                                    <RiTrophyLine style={{ fontSize: '2rem', opacity: 0.8 }} />
                                    <div>
                                        <h4 style={{ margin: '0 0 5px 0' }}>{activeExamToday.title}</h4>
                                        <p style={{ margin: '0', fontSize: '0.9rem' }}><strong>{activeExamToday.todaySub.code}</strong>: {getSubjectName(activeExamToday.todaySub.code)}</p>
                                        <div style={{ marginTop: '8px', fontSize: '0.8rem', display: 'flex', gap: '15px', opacity: 0.9 }}>
                                            <span><RiTimeLine /> {activeExamToday.todaySub.startTime} - {activeExamToday.todaySub.endTime}</span>
                                            <span><RiFilePaperLine /> {activeExamToday.todaySub.portion}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2. Logic: Table or Suspension Notice */}
                        {(!activeExamPeriod || activeExamPeriod.type.includes('CT')) ? (
                            dayOrder && masterData.timetable[dayOrder] && (
                                <div className="table-overflow-container">
                                    <table className="timetable-data">
                                        <thead>
                                            <tr><th>Hour</th><th>Course</th><th>Faculty</th></tr>
                                        </thead>
                                        <tbody>
                                            {masterData.timetable[dayOrder].map((code, index) => {
                                                const { name, faculty } = getPeriodDetails(code);
                                                return (
                                                    <tr key={index}>
                                                        <td className="hour-val">{index + 1}</td>
                                                        <td className="course-info">
                                                            <div className="course-code-label">{code}</div>
                                                            <div className="course-name-label">{name}</div>
                                                        </td>
                                                        <td className="faculty-info">{faculty}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )
                        ) : (
                            <div className="major-exam-notice" style={{ padding: '20px', background: 'var(--bg-hover)', borderRadius: '12px', border: '1px dashed var(--border-color)', display: 'flex', gap: '12px', color: 'var(--text-sub)' }}>
                                <RiInformationLine style={{ fontSize: '1.5rem', color: 'var(--accent)' }} />
                                <div>
                                    <p style={{ margin: '0', fontWeight: 'bold' }}>Classes Suspended</p>
                                    <p style={{ margin: '0', fontSize: '0.85rem' }}>Suspended for {activeExamPeriod.title}.</p>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        )}

        {/* REMAINING SECTIONS (UNTOUCHED ORDER) */}
        <section className="user-academic-details">
          <div className="info-grid-small">
            <div className="info-item">
              <span className="info-label">Batch</span>
              <span className="info-value">{userProfile.batch}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Department</span>
              <span className="info-value">{userProfile.department}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Section</span>
              <span className="info-value">{userProfile.section}</span>
            </div>
          </div>
        </section>

        <section className="updates-live-section">
          <div className="section-header">
            <h2 className="section-title">Live Updates</h2>
            {isAdmin && !isEditingNote && (
              <button onClick={() => { setTempNote(todayNote); setIsEditingNote(true); }} className="edit-trigger">Edit</button>
            )}
          </div>
          {isEditingNote ? (
            <div className="edit-form">
              <textarea className="edit-textarea" value={tempNote} onChange={(e) => setTempNote(e.target.value)} />
              <div className="form-buttons">
                <button onClick={handleSaveNote} disabled={isSaving} className="save-btn">{isSaving ? "Saving..." : "Save Update"}</button>
                <button onClick={() => setIsEditingNote(false)} disabled={isSaving} className="cancel-btn">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="message-container"><p className="message-body">{todayNote}</p></div>
          )}
        </section>

        <section className="updates-general-section">
          <div className="section-header">
            <h2 className="section-title">General Updates</h2>
            {isAdmin && !isEditingGeneral && (
              <button onClick={() => { setTempGeneral(generalUpdate); setIsEditingGeneral(true); }} className="edit-trigger">Edit</button>
            )}
          </div>
          {isEditingGeneral ? (
            <div className="edit-form">
              <textarea className="edit-textarea" value={tempGeneral} onChange={(e) => setTempGeneral(e.target.value)} />
              <div className="form-buttons">
                <button onClick={handleSaveGeneral} disabled={isSaving} className="save-btn">{isSaving ? "Saving..." : "Save Update"}</button>
                <button onClick={() => setIsEditingGeneral(false)} disabled={isSaving} className="cancel-btn">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="message-container"><p className="message-body">{generalUpdate || "No general notices."}</p></div>
          )}
        </section>

      </div>
    </div>
  );
};

export default Home;