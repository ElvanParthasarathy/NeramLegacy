import React, { useState, useEffect, forwardRef } from "react";
import { db, auth } from "../firebase"; // Added auth to imports
import { ref, onValue } from "firebase/database"; 
import LiveCalendarEmbed from "../components/LiveCalendarEmbed";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const CustomCalendarButton = forwardRef(({ onClick }, ref) => (
  <button className="calendar-trigger-btn" onClick={onClick} ref={ref} type="button">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
      <line x1="16" y1="2" x2="16" y2="6"></line>
      <line x1="8" y1="2" x2="8" y2="6"></line>
      <line x1="3" y1="10" x2="21" y2="10"></line>
    </svg>
  </button>
));

function CalendarPage() {
  const [allCalendar, setAllCalendar] = useState([]); 
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [eventResults, setEventResults] = useState([]); 
  const [viewDate, setViewDate] = useState(new Date()); 
  const [loading, setLoading] = useState(true);
  const [userBatch, setUserBatch] = useState(null); // Added state for the detected batch

  const formatDate = (date) => {
    if (!date) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayString = formatDate(new Date());

  // --- UPDATED: FETCH BATCH FROM PROFILE AND THEN CALENDAR ---
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    // 1. Get student batch from profile
    const userRef = ref(db, `users/${user.uid}`);
    const unsubscribeProfile = onValue(userRef, (userSnap) => {
      const profile = userSnap.val() || {};
      const detectedBatch = profile.batch; // No fallback here to ensure accuracy
      setUserBatch(detectedBatch);

      if (detectedBatch) {
        // 2. Only fetch calendar events if batch exists
        const calendarRef = ref(db, `calendars/${detectedBatch}/events`);
        onValue(calendarRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const eventsArray = Array.isArray(data) ? data : Object.values(data);
            setAllCalendar(eventsArray);
          } else {
            setAllCalendar([]);
          }
          setLoading(false);
        });
      } else {
        setAllCalendar([]);
        setLoading(false);
      }
    });

    return () => unsubscribeProfile(); 
  }, []);

  // LOGIC FOR TOP DATE CHECKER
  useEffect(() => {
    const dateStr = formatDate(selectedDate);
    const events = allCalendar.filter(e => e.date === dateStr);
    setEventResults(events);
  }, [selectedDate, allCalendar]);

  const handlePrevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));

  // GROUPING LOGIC FOR MONTHLY TABLE
  const currentMonthEvents = allCalendar.filter(item => {
    const [y, m, d] = item.date.split('-').map(Number);
    const itemDate = new Date(y, m - 1, d);
    return (
      itemDate.getMonth() === viewDate.getMonth() &&
      itemDate.getFullYear() === viewDate.getFullYear()
    );
  });

  const groupedEvents = currentMonthEvents.reduce((acc, event) => {
    if (!acc[event.date]) acc[event.date] = [];
    acc[event.date].push(event);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedEvents).sort();

  return (
    <div className="calendar-view">
      <div className="calendar-container">
        
        <header className="page-header">
          <h1 className="page-title">Academic Calendar</h1>
          <p className="page-subtitle">Schedule, Events, and Important Dates</p>
        </header>

        {/* TOP CHECKER SECTION */}
        <section className="event-checker-section">
          <label className="input-label">Check Event by Date</label>
          <div className="checker-controls">
            <input type="text" className="date-input" readOnly value={selectedDate.toLocaleDateString('en-GB')} />
            <div className="picker-container">
              <DatePicker 
                selected={selectedDate} 
                onChange={(date) => setSelectedDate(date)}
                customInput={<CustomCalendarButton />}
                popperPlacement="right-start"
              />
            </div>
          </div>

          <div className="result-display">
            <div className="result-date">{selectedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div className="result-text-stack" style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {!userBatch ? (
                <div>Please select a Batch in Profile to view events.</div>
              ) : eventResults.length > 0 ? eventResults.map((ev, i) => (
                <div key={i} className="checker-event-item">
                  <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>{ev.title}</div>
                  <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>{ev.fullTime}</div>
                </div>
              )) : <div>No academic event scheduled.</div>}
            </div>
          </div>
        </section>

        {/* MONTHLY GRID VIEW */}
        <section className="grid-view-section">
          <h3 className="section-heading">Monthly Grid View</h3>
          <nav className="table-navigation">
            <button className="nav-btn" onClick={handlePrevMonth}>Prev</button>
            <h4 className="current-month-display">{viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h4>
            <button className="nav-btn" onClick={handleNextMonth}>Next</button>
          </nav>

          <div className="table-wrapper">
            <table className="calendar-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Events</th>
                </tr>
              </thead>
              <tbody>
                {!userBatch ? (
                   <tr className="empty-row">
                    <td colSpan="3">Batch not set. Configure your Batch in Profile Settings.</td>
                  </tr>
                ) : sortedDates.length > 0 ? (
                  sortedDates.map((dateStr) => {
                    const [y, m, d] = dateStr.split('-');
                    const displayDate = `${d}/${m}/${y}`;
                    const isToday = dateStr === todayString;
                    const dayName = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });

                    return (
                      <tr key={dateStr} className={isToday ? "row-today" : ""}>
                        <td className="cell-date" style={{ fontWeight: '700', verticalAlign: 'top' }}>{displayDate}</td>
                        <td className="cell-day" style={{ verticalAlign: 'top' }}>{dayName}</td>
                        <td className="cell-event">
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {groupedEvents[dateStr].map((item, idx) => (
                              <div key={idx} className="inner-event-pill" style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: '600', fontSize: '1rem' }}>{item.title}</span>
                                <span style={{ fontSize: '0.85rem', opacity: 0.65 }}>{item.fullTime}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr className="empty-row">
                    <td colSpan="3">{loading ? "Loading live data..." : "No events scheduled for this month."}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="live-feed-section">
          <h3 className="section-heading">Live Calendar Feed</h3>
          <LiveCalendarEmbed />
        </section>

        <section className="download-section">
          <h3 className="section-heading">Official Documents</h3>
          <p className="download-text">Download the official academic calendar PDF for offline use.</p>
          <a href="/pdfs/academic-calendar.pdf" target="_blank" rel="noopener noreferrer" className="download-btn">Download PDF</a>
        </section>

      </div>
    </div>
  );
}

export default CalendarPage;