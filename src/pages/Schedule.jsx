import React, { useState, useEffect, forwardRef } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// Firebase Imports
import { db, auth } from "../firebase";
import { ref, onValue } from "firebase/database";

// REMOVED static JSON imports

const daysOrder = ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CustomCalendarButton = forwardRef(({ onClick }, ref) => (
  <button className="round-calendar-btn" onClick={onClick} ref={ref} type="button">
    <i className="ri-calendar-event-fill"></i>
  </button>
));

const Schedule = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dayOrder, setDayOrder] = useState("");
  const [todayNote, setTodayNote] = useState("");
  const [loading, setLoading] = useState(true);

  // Dynamic Data States
  const [masterData, setMasterData] = useState({
    courses: [],
    counseling: { counselors: [], coordinators: {} },
    timetable: {}
  });

  // NEW: Dynamic Calendar state to replace static JSONs
  const [allCalendar, setAllCalendar] = useState([]); 

  // --- STEP 1: FETCH DYNAMIC PROFILE, SCHEDULE & CALENDAR ---
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const userRef = ref(db, `users/${user.uid}`);
    onValue(userRef, (userSnap) => {
      const profile = userSnap.val();
      
      if (profile?.batch && profile?.department && profile?.section) {
        const userBatch = profile.batch; // e.g., "2023-2027"

        // --- FETCH LIVE CALENDAR DATA HERE ---
        onValue(ref(db, `calendars/${userBatch}/events`), (calSnap) => {
          if (calSnap.exists()) {
            const data = calSnap.val();
            setAllCalendar(Array.isArray(data) ? data : Object.values(data));
          }
        });

        const schedulePath = `schedules/${profile.batch}/${profile.department}/${profile.section}`;
        const scheduleRef = ref(db, schedulePath);
        
        onValue(scheduleRef, (scheduleSnap) => {
          if (scheduleSnap.exists()) {
            setMasterData(scheduleSnap.val());
          }
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });
  }, []);

  // --- STEP 2: LIVE CALENDAR & DAY ORDER LOGIC ---
  useEffect(() => {
    // Standard format for matching YYYY-MM-DD
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(currentDate.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;

    // Look for events on this date in the live state
    const todayEvents = allCalendar.filter(event => event.date === todayStr);
    
    // Check if any of today's events indicate a Holiday or a special Order
    const holidayEvent = todayEvents.find(e => e.title.toLowerCase().includes("holiday"));
    const orderEvent = todayEvents.find(e => e.title.toLowerCase().includes("order"));

    if (holidayEvent) {
      setTodayNote(`Holiday: ${holidayEvent.title}`);
      setDayOrder("");
      return;
    } 
    
    if (orderEvent) {
      const order = ["Monday", ...daysOrder].find(day => orderEvent.title.includes(day));
      if (order) {
        setDayOrder(order);
        setTodayNote(`Following ${order} Order schedule.`);
        return;
      }
    }

    // Default Fallback Logic
    const weekday = currentDate.getDay();
    if (weekday === 0) {
      setTodayNote("Today is Sunday. No classes.");
      setDayOrder("");
    } else {
      const order = ["Monday", ...daysOrder][weekday - 1];
      if (order === "Monday") {
        setTodayNote("Today is Monday. No classes.");
        setDayOrder("");
      } else {
        setDayOrder(order);
        setTodayNote(`Today is ${order}.`);
      }
    }
  }, [currentDate, allCalendar]); // Watches allCalendar for live sync updates

  // --- STEP 3: HELPER TO RESOLVE PERIOD DETAILS (Untouched) ---
  const getPeriodDetails = (code) => {
    if (!code) return { name: "", faculty: "", code: "" };

    if (code.includes("/")) {
      const splitCodes = code.split("/").map(c => c.trim());
      const courses = splitCodes.map(c => {
        const pureCode = c.split(" ")[0].trim();
        return masterData.courses.find(fc => fc.code === pureCode);
      }).filter(Boolean);

      if (courses.length > 0) {
        return {
          code, 
          name: courses.map(c => c.name).join(" / "),
          faculty: courses.map(c => c.faculty).join(" / ")
        };
      }
    }

    const pureCode = code.split(" ")[0].trim();
    const course = masterData.courses.find((c) => c.code === pureCode);
    return course || { name: code, faculty: "", code };
  };

  if (loading) return <div className="loading-container">Syncing Schedule Data...</div>;

  return (
    <div className="schedule-view">
      <div className="schedule-container">
        
        <header className="page-header">
          <h1 className="page-title">Weekly Timetable</h1>
          <p className="page-subtitle">Schedule, Course Details & Faculty Info</p>
        </header>

        <section className="controls-section">
          <div className="status-banner">{todayNote}</div>
          <div className="date-picker-group">
            <input type="text" className="date-display" readOnly value={currentDate.toLocaleDateString('en-GB', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' })} />
            <div className="picker-trigger">
              <DatePicker selected={currentDate} onChange={(date) => setCurrentDate(date)} customInput={<CustomCalendarButton />} popperPlacement="bottom-end" />
            </div>
          </div>
        </section>

        {/* TODAY'S VIEW */}
        {dayOrder && masterData.timetable[dayOrder] && (
          <section className="today-schedule-section">
            <h2 className="section-title">Today's Schedule ({dayOrder})</h2>
            <div className="table-overflow">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Hour</th>
                    <th>Course</th>
                    <th>Faculty</th>
                  </tr>
                </thead>
                <tbody>
                  {masterData.timetable[dayOrder].map((code, index) => {
                    const { name, faculty } = getPeriodDetails(code);
                    return (
                      <tr key={index}>
                        <td className="cell-hour">{index + 1}</td>
                        <td className="cell-course">
                          <div className="course-code">{code}</div>
                          <div className="course-name">{name}</div>
                        </td>
                        <td className="cell-faculty">{faculty}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* WEEKLY OVERVIEW CARDS */}
        <section className="weekly-overview-section">
          {daysOrder.map(day => (
            <article key={day} className="day-card">
              <h3 className="day-title">{day}</h3>
              {masterData.timetable[day] && masterData.timetable[day].length > 0 ? (
                <div className="table-overflow">
                  <table className="schedule-table mini">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Course</th>
                        <th>Faculty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {masterData.timetable[day].map((code, index) => {
                        const { name, faculty } = getPeriodDetails(code);
                        return (
                          <tr key={index}>
                            <td className="cell-hour">{index + 1}</td>
                            <td className="cell-course">
                              <div className="course-code">{code}</div>
                              <div className="course-name">{name}</div>
                            </td>
                            <td className="cell-faculty">{faculty}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="no-data-text">No classes scheduled.</p>
              )}
            </article>
          ))}
        </section>

        {/* ALL COURSES DIRECTORY */}
        <section className="courses-directory-section">
          <div className="info-card full-width">
            <h2 className="section-title">Academic Courses</h2>
            <div className="table-overflow">
              <table className="schedule-table courses-list">
                <thead>
                  <tr>
                    <th>Course ID</th>
                    <th>Course Name</th>
                    <th>Handling Faculty</th>
                    <th>Total Periods</th>
                  </tr>
                </thead>
                <tbody>
                  {masterData.courses.length > 0 ? (
                    masterData.courses.map((course, idx) => (
                      <tr key={idx}>
                        <td className="cell-id"><strong>{course.code}</strong></td>
                        <td className="cell-name">{course.name}</td>
                        <td className="cell-faculty">{course.faculty}</td>
                        <td className="cell-periods">{course.periods}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="4" className="no-data-text">No course data available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* COUNSELING SECTION */}
        <section className="staff-info-section">
          <article className="info-card">
            <h2 className="section-title">Class Counselors</h2>
            <ul className="info-list">
              {masterData.counseling.counselors.length > 0 ? (
                masterData.counseling.counselors.map((counselor, idx) => (
                  <li key={idx}>{counselor}</li>
                ))
              ) : <li>No counselors assigned.</li>}
            </ul>
          </article>

          <article className="info-card">
            <h2 className="section-title">Key Coordinators</h2>
            <ul className="info-list">
              {Object.entries(masterData.counseling.coordinators).length > 0 ? (
                Object.entries(masterData.counseling.coordinators).map(([title, name]) => (
                  <li key={title}>
                    <span className="info-label">{title}:</span> {name}
                  </li>
                ))
              ) : <li>No coordinators assigned.</li>}
            </ul>
          </article>
        </section>

      </div>
    </div>
  );
};

export default Schedule;