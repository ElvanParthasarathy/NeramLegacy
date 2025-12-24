import React, { useState, useEffect } from 'react';
import { db } from "../../firebase";
import { ref, onValue, set, remove } from "firebase/database";
import { 
  RiTimeLine, RiBuilding4Line, RiGroupLine, 
  RiAddLine, RiDeleteBin6Line, RiEditLine, 
  RiCheckLine, RiCloseLine, RiInformationLine, RiNodeTree
} from 'react-icons/ri';

const StructureManager = () => {
  // Static Data
  const departments = ["ECE", "IT", "CSE", "CSBS", "AIML"];

  // Database States
  const [hierarchy, setHierarchy] = useState({});
  
  // Creation States
  const [batchStart, setBatchStart] = useState("");
  const [batchEnd, setBatchEnd] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [newSection, setNewSection] = useState("");

  // Edit States
  const [editingSec, setEditingSec] = useState(null); 

  useEffect(() => {
    const configRef = ref(db, 'academic_hierarchy');
    const unsubscribe = onValue(configRef, (snapshot) => {
      setHierarchy(snapshot.exists() ? snapshot.val() : {});
    });
    return () => unsubscribe();
  }, []);

  // --- HIERARCHY LOGIC ---
  const handleCreateBatch = async () => {
    if (!batchStart || !batchEnd) return alert("Please enter both years");
    const label = `${batchStart}-${batchEnd}`;
    await set(ref(db, `academic_hierarchy/${label}`), { initialized: true });
    setBatchStart(""); setBatchEnd("");
    alert(`Batch ${label} initialized!`);
  };

  const handleAddSection = async () => {
    if (!selectedBatch || !selectedDept || !newSection) {
      return alert("Complete all fields to map a section.");
    }
    const sec = newSection.toUpperCase().trim();
    const currentSections = hierarchy[selectedBatch]?.[selectedDept] || [];
    
    if (currentSections.includes(sec)) return alert("Section already exists!");

    const updatedSections = [...currentSections, sec].sort(); // Keep them A, B, C order
    await set(ref(db, `academic_hierarchy/${selectedBatch}/${selectedDept}`), updatedSections);
    setNewSection("");
  };

  const handleUpdateSection = async () => {
    const { batch, dept, oldVal, newVal } = editingSec;
    const cleanNewVal = newVal.toUpperCase().trim();
    const currentSections = hierarchy[batch][dept];
    const updatedSections = currentSections.map(s => s === oldVal ? cleanNewVal : s);
    await set(ref(db, `academic_hierarchy/${batch}/${dept}`), updatedSections);
    setEditingSec(null);
  };

  // --- DELETE LOGIC ---
  const deleteBatch = async (batch) => {
    if (window.confirm(`Delete Batch ${batch}? This will remove all associated students' academic links.`)) {
      await remove(ref(db, `academic_hierarchy/${batch}`));
    }
  };

  const deleteDept = async (batch, dept) => {
    if (window.confirm(`Remove ${dept} from ${batch}?`)) {
      await remove(ref(db, `academic_hierarchy/${batch}/${dept}`));
    }
  };

  return (
    <div className="settings-section-content animate-fade-in">
      <div className="section-header-inline">
        <h2><RiNodeTree /> Academic Structure</h2>
        <p>Define how batches, departments, and sections are organized.</p>
      </div>

      <div className="admin-grid-layout">
        
        {/* LEFT COLUMN: FORMS */}
        <div className="admin-forms-column">
          
          {/* STEP 1: BATCH */}
          <div className="settings-card">
            <h3><RiTimeLine /> 1. Initialize New Batch</h3>
            <div className="settings-row-vertical">
              <div className="dual-input">
                <input 
                  type="number" placeholder="Start (2023)" 
                  value={batchStart} onChange={e => setBatchStart(e.target.value)}
                />
                <span className="input-divider">-</span>
                <input 
                  type="number" placeholder="End (2027)" 
                  value={batchEnd} onChange={e => setBatchEnd(e.target.value)}
                />
              </div>
              <button onClick={handleCreateBatch} className="btn-primary-full">
                <RiAddLine /> Create Batch Node
              </button>
            </div>
          </div>

          {/* STEP 2: MAPPING */}
          <div className="settings-card">
            <h3><RiGroupLine /> 2. Map Sections</h3>
            <div className="settings-row-vertical">
              <label>Target Batch</label>
              <select value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)}>
                <option value="">-- Select --</option>
                {Object.keys(hierarchy).map(b => <option key={b} value={b}>{b}</option>)}
              </select>

              <label>Department</label>
              <select value={selectedDept} onChange={e => setSelectedDept(e.target.value)}>
                <option value="">-- Select --</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>

              <label>Section Name</label>
              <div className="input-with-btn">
                <input 
                  type="text" placeholder="e.g. A" 
                  value={newSection} onChange={e => setNewSection(e.target.value)}
                />
                <button onClick={handleAddSection} className="btn-success-sq"><RiAddLine /></button>
              </div>
            </div>
          </div>

          <div className="info-box">
            <RiInformationLine />
            <p>Changes here will immediately update dropdowns for students in their Settings page.</p>
          </div>
        </div>

        {/* RIGHT COLUMN: PREVIEW TREE */}
        <div className="admin-tree-column">
          <div className="settings-card tree-card">
            <h3>Current Academic Tree</h3>
            
            <div className="tree-viewport">
              {Object.keys(hierarchy).length === 0 ? (
                <div className="empty-tree">No batches initialized.</div>
              ) : (
                Object.keys(hierarchy).sort().reverse().map(batch => (
                  <div key={batch} className="tree-batch-node">
                    <div className="node-label batch">
                      <span><strong>Batch {batch}</strong></span>
                      <RiDeleteBin6Line className="node-del" onClick={() => deleteBatch(batch)} />
                    </div>

                    <div className="tree-dept-list">
                      {Object.keys(hierarchy[batch]).map(dept => dept !== 'initialized' && (
                        <div key={dept} className="tree-dept-node">
                          <div className="node-label dept">
                            <span>{dept}</span>
                            <RiDeleteBin6Line className="node-del" onClick={() => deleteDept(batch, dept)} />
                          </div>

                          <div className="tree-section-grid">
                            {hierarchy[batch][dept].map(sec => (
                              <div key={sec} className="tree-sec-pill">
                                {editingSec?.oldVal === sec && editingSec?.dept === dept && editingSec?.batch === batch ? (
                                  <div className="pill-edit">
                                    <input 
                                      value={editingSec.newVal}
                                      onChange={e => setEditingSec({...editingSec, newVal: e.target.value})}
                                    />
                                    <RiCheckLine onClick={handleUpdateSection} />
                                  </div>
                                ) : (
                                  <>
                                    <span>{sec}</span>
                                    <div className="pill-btns">
                                      <RiEditLine onClick={() => setEditingSec({batch, dept, oldVal: sec, newVal: sec})} />
                                      <RiDeleteBin6Line onClick={() => {
                                        const updated = hierarchy[batch][dept].filter(s => s !== sec);
                                        set(ref(db, `academic_hierarchy/${batch}/${dept}`), updated);
                                      }} />
                                    </div>
                                  </>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default StructureManager;