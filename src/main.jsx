
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import QRCode from "qrcode";
import "./styles.css";

const UPI_ID = "deepthipriya@ybl";
const AMOUNT = "2100";
const BRAND_NAME = "Deepthi Priya";
const WHATSAPP_NUMBER = "918801028315";
const STORAGE_KEY = "deepthi_leads";

const emptyForm = { name: "", phone: "", profession: "", details: "" };

function getLeads() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveLeads(leads) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
}

function App() {
  const [page, setPage] = useState("form");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [lead, setLead] = useState(null);
  const [qr, setQr] = useState("");
  const [whatsappClicked, setWhatsappClicked] = useState(false);
  const [leads, setLeads] = useState(getLeads());

  const upiLink = useMemo(() => {
    if (!lead) return "";
    return `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(BRAND_NAME)}&am=${AMOUNT}&cu=INR&tn=${encodeURIComponent("Registration " + lead.id)}`;
  }, [lead]);

  const whatsappLink = useMemo(() => {
    if (!lead) return "#";
    const msg =
`Hello Deepthi Madam,

I completed registration/payment.

Lead ID: ${lead.id}
Name: ${lead.name}
Mobile: ${lead.phone}
Profession: ${lead.profession}
Details: ${lead.details || "-"}
Amount: Rs. 2,100
UPI Paid To: ${UPI_ID}

I am attaching the UPI payment screenshot here.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }, [lead]);

  useEffect(() => {
    if (page === "payment" && upiLink) {
      QRCode.toDataURL(upiLink, { width: 300, margin: 2 }).then(setQr);
    }
  }, [page, upiLink]);

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter full name";
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) e.phone = "Enter valid 10-digit mobile number";
    if (form.profession.trim().length < 2) e.profession = "Enter profession";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function updateStatus(id, status) {
    const updated = getLeads().map(x => x.id === id ? { ...x, status, updatedAt: new Date().toLocaleString() } : x);
    saveLeads(updated);
    setLeads(updated);
    if (lead?.id === id) setLead({ ...lead, status });
  }

  function submitLead(e) {
    e.preventDefault();
    if (!validate()) return;

    const newLead = {
      id: "DP-" + Date.now(),
      ...form,
      amount: "2100",
      upiId: UPI_ID,
      status: "Payment Pending",
      createdAt: new Date().toLocaleString()
    };

    const all = [newLead, ...getLeads()];
    saveLeads(all);
    setLeads(all);
    setLead(newLead);
    setPage("payment");
  }

  function exportCSV() {
    const rows = getLeads();
    if (!rows.length) {
      alert("No leads found");
      return;
    }

    const headers = ["Lead ID","Name","Phone","Profession","Details","Amount","UPI ID","Status","Created At","Updated At"];
    const csvRows = [
      headers.join(","),
      ...rows.map(r => [
        r.id, r.name, r.phone, r.profession, r.details, r.amount, r.upiId, r.status, r.createdAt, r.updatedAt || ""
      ].map(v => `"${String(v || "").replaceAll('"', '""')}"`).join(","))
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deepthi-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearLeads() {
    if (confirm("Delete all saved leads from this browser?")) {
      saveLeads([]);
      setLeads([]);
    }
  }

  if (page === "admin") {
    return (
      <main className="page admin-page">
        <section className="panel">
          <div className="topbar">
            <div>
              <p className="tag">Local Admin</p>
              <h1>Leads</h1>
              <p className="desc">Saved in this browser. Export CSV and open in Excel.</p>
            </div>
            <div className="actions">
              <button onClick={() => setPage("form")}>Back to Form</button>
              <button onClick={exportCSV}>Export Excel/CSV</button>
              <button className="danger" onClick={clearLeads}>Clear</button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Lead ID</th><th>Name</th><th>Phone</th><th>Profession</th><th>Amount</th><th>Status</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {leads.length === 0 ? (
                  <tr><td colSpan="7">No leads yet</td></tr>
                ) : leads.map(x => (
                  <tr key={x.id}>
                    <td>{x.id}</td><td>{x.name}</td><td>{x.phone}</td><td>{x.profession}</td><td>₹{x.amount}</td><td>{x.status}</td><td>{x.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    );
  }

  if (page === "payment") {
    return (
      <main className="page">
        <section className="payment-card">
          <p className="tag">Step 2</p>
          <h1>Complete ₹2,100 UPI Payment</h1>
          <p className="desc">Scan QR or open UPI app. Then send screenshot to WhatsApp.</p>

          <div className="qrbox">
            {qr && <img src={qr} alt="UPI QR" />}
            <p><b>UPI:</b> {UPI_ID}</p>
          </div>

          <div className="info">
            <p><b>Lead ID:</b> {lead.id}</p>
            <p><b>Name:</b> {lead.name}</p>
            <p><b>Mobile:</b> {lead.phone}</p>
            <p><b>Profession:</b> {lead.profession}</p>
            <p><b>Amount:</b> ₹2,100</p>
          </div>

          <a className="btn" href={upiLink} onClick={() => updateStatus(lead.id, "UPI Payment Opened")}>Pay ₹2,100 via UPI App</a>

          <a
            className="btn whatsapp"
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              setWhatsappClicked(true);
              updateStatus(lead.id, "WhatsApp Receipt Step Opened");
            }}
          >
            Send Receipt to WhatsApp
          </a>

          <button
            className="dark"
            onClick={() => {
              if (!whatsappClicked) {
                alert("First click Send Receipt to WhatsApp and attach screenshot.");
                return;
              }
              updateStatus(lead.id, "Submitted - Receipt Sent");
              setPage("success");
            }}
          >
            I Sent Receipt - Show Success
          </button>

          <p className="warn">For UPI-only, real payment auto-check is not possible. Screenshot confirmation is required.</p>
        </section>
      </main>
    );
  }

  if (page === "success") {
    return (
      <main className="page">
        <section className="success-card">
          <div className="check">✓</div>
          <h1>Registration Submitted</h1>
          <p className="desc">Your details and payment receipt step are submitted.</p>
          <div className="info">
            <p><b>Lead ID:</b> {lead.id}</p>
            <p><b>Name:</b> {lead.name}</p>
            <p><b>Mobile:</b> {lead.phone}</p>
            <p><b>Status:</b> Receipt Sent to WhatsApp</p>
          </div>
          <button onClick={() => { setForm(emptyForm); setLead(null); setWhatsappClicked(false); setPage("form"); }}>Register Another</button>
          <button className="light" onClick={() => setPage("admin")}>View Leads / Export Excel</button>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="card">
        <div className="left">
          <button className="admin-link" onClick={() => setPage("admin")}>View Leads</button>
          <p className="tag">Lead Registration</p>
          <h1>Deepthi Priya Session Registration</h1>
          <p className="desc">Fill your details. Pay ₹2,100 via UPI QR and send receipt to WhatsApp.</p>
          <div className="amount">
            <span>Registration Fee</span>
            <strong>₹2,100</strong>
            <small>{UPI_ID}</small>
          </div>
        </div>

        <form onSubmit={submitLead}>
          <label>Full Name *
            <input name="name" value={form.name} onChange={(e) => {setForm({...form, name:e.target.value}); setErrors({...errors, name:""});}} placeholder="Enter full name" />
            {errors.name && <small>{errors.name}</small>}
          </label>

          <label>Mobile Number *
            <input name="phone" value={form.phone} onChange={(e) => {setForm({...form, phone:e.target.value}); setErrors({...errors, phone:""});}} maxLength="10" inputMode="numeric" placeholder="10-digit mobile" />
            {errors.phone && <small>{errors.phone}</small>}
          </label>

          <label>Profession *
            <input name="profession" value={form.profession} onChange={(e) => {setForm({...form, profession:e.target.value}); setErrors({...errors, profession:""});}} placeholder="Student / Employee / Business" />
            {errors.profession && <small>{errors.profession}</small>}
          </label>

          <label>Details
            <textarea name="details" value={form.details} onChange={(e) => setForm({...form, details:e.target.value})} rows="4" placeholder="Enter requirement/details"></textarea>
          </label>

          <button type="submit">Register & Continue to Payment</button>
        </form>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
