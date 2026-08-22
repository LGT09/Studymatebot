import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';

export default function Home() {
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const [countdown, setCountdown] = useState(5);
  const [activeTab, setActiveTab] = useState('scan');

  // Scan state
  const [scanTarget, setScanTarget] = useState('');
  const [scanStatus, setScanStatus] = useState('idle');
  const [scanTaskId, setScanTaskId] = useState('');
  const [scanResult, setScanResult] = useState(null);

  // Brute‑force state
  const [bfTarget, setBfTarget] = useState('');
  const [bfUsername, setBfUsername] = useState('');
  const [bfUserField, setBfUserField] = useState('email');
  const [bfPassField, setBfPassField] = useState('password');
  const [bfMaxLength, setBfMaxLength] = useState(4);
  const [bfCharset, setBfCharset] = useState('abcdefghijklmnopqrstuvwxyz0123456789');
  const [bfStatus, setBfStatus] = useState('idle');
  const [bfTaskId, setBfTaskId] = useState('');
  const [bfFound, setBfFound] = useState(null);
  const [bfProgress, setBfProgress] = useState({ processed: 0, total: 0 });

  const scanInterval = useRef(null);
  const bfInterval = useRef(null);

  // Disclaimer countdown
  useEffect(() => {
    if (countdown === 0) {
      setShowDisclaimer(false);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Scan submission
  const handleScan = async (e) => {
    e.preventDefault();
    setScanStatus('pending');
    const res = await fetch('/api/scan/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: scanTarget }),
    });
    const data = await res.json();
    setScanTaskId(data.taskId);
    if (scanInterval.current) clearInterval(scanInterval.current);
    scanInterval.current = setInterval(async () => {
      const statusRes = await fetch(`/api/scan/status?taskId=${data.taskId}`);
      const statusData = await statusRes.json();
      setScanStatus(statusData.status);
      if (statusData.status === 'completed' || statusData.status === 'failed') {
        clearInterval(scanInterval.current);
        setScanResult(statusData.result);
      }
    }, 2000);
  };

  // Brute‑force start
  const handleBruteforce = async (e) => {
    e.preventDefault();
    setBfStatus('pending');
    const res = await fetch('/api/bruteforce/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: bfTarget,
        username: bfUsername,
        usernameField: bfUserField,
        passwordField: bfPassField,
        maxLength: bfMaxLength,
        charset: bfCharset,
      }),
    });
    const data = await res.json();
    setBfTaskId(data.taskId);
    // Poll status
    if (bfInterval.current) clearInterval(bfInterval.current);
    bfInterval.current = setInterval(async () => {
      const statusRes = await fetch(`/api/bruteforce/status?taskId=${data.taskId}`);
      const statusData = await statusRes.json();
      setBfStatus(statusData.status);
      setBfProgress({ processed: statusData.processed || 0, total: statusData.total || 0 });
      if (statusData.status === 'completed' || statusData.status === 'failed') {
        clearInterval(bfInterval.current);
        setBfFound(statusData.found || 'Not found');
      }
    }, 2000);

    // Trigger work repeatedly
    async function doWork() {
      while (true) {
        const workRes = await fetch(`/api/bruteforce/work?taskId=${data.taskId}`);
        const workData = await workRes.json();
        if (workData.done) break;
        await new Promise(r => setTimeout(r, 500));
      }
    }
    doWork();
  };

  return (
    <div>
      <Head>
        <title>Hindrance – Auth Annihilator</title>
        <meta name="description" content="Serverless authentication testing tool" />
      </Head>

      {/* Disclaimer Overlay */}
      {showDisclaimer && (
        <div className="disclaimer-overlay">
          <div className="disclaimer-box">
            <h1>⚠️ EDUCATIONAL PURPOSE ONLY</h1>
            <p>This tool is for security research and educational testing on systems you own or have explicit permission to test.</p>
            <p><strong>Misuse is strictly prohibited.</strong> The developers assume no liability.</p>
            <div className="countdown">{countdown}</div>
            <p>You will be redirected automatically in {countdown} seconds.</p>
            <button onClick={() => setShowDisclaimer(false)} className="accept-btn">
              I Understand & Accept
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container">
        <div className="card">
          <h1>🔓 Hindrance Web</h1>
          <p className="subtitle">Bypass auth + brute‑force – serverless, no keys</p>

          <div className="tabs">
            <button
              className={activeTab === 'scan' ? 'active' : ''}
              onClick={() => setActiveTab('scan')}
            >
              🔍 Scan
            </button>
            <button
              className={activeTab === 'bruteforce' ? 'active' : ''}
              onClick={() => setActiveTab('bruteforce')}
            >
              🔑 Brute‑Force
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'scan' && (
              <>
                <form onSubmit={handleScan}>
                  <div className="form-group">
                    <label>Target URL</label>
                    <input
                      type="url"
                      required
                      value={scanTarget}
                      onChange={(e) => setScanTarget(e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">🚀 Launch Scan</button>
                </form>
                <hr />
                <div className="status-area">
                  <div className="status-row">
                    <span>Status: <span className={`badge ${scanStatus}`}>{scanStatus}</span></span>
                    <span>Task: {scanTaskId || '-'}</span>
                  </div>
                  {scanResult && (
                    <div className="result-box">
                      <pre>{JSON.stringify(scanResult, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'bruteforce' && (
              <>
                <form onSubmit={handleBruteforce}>
                  <div className="form-group">
                    <label>Login URL</label>
                    <input
                      type="url"
                      required
                      value={bfTarget}
                      onChange={(e) => setBfTarget(e.target.value)}
                      placeholder="https://example.com/login"
                    />
                  </div>
                  <div className="form-group">
                    <label>Username</label>
                    <input
                      type="text"
                      required
                      value={bfUsername}
                      onChange={(e) => setBfUsername(e.target.value)}
                      placeholder="admin"
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Username Field</label>
                      <input
                        type="text"
                        value={bfUserField}
                        onChange={(e) => setBfUserField(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Password Field</label>
                      <input
                        type="text"
                        value={bfPassField}
                        onChange={(e) => setBfPassField(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Max Length</label>
                      <input
                        type="number"
                        min="1"
                        max="6"
                        value={bfMaxLength}
                        onChange={(e) => setBfMaxLength(parseInt(e.target.value) || 4)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Charset</label>
                      <input
                        type="text"
                        value={bfCharset}
                        onChange={(e) => setBfCharset(e.target.value)}
                        placeholder="abc123"
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-danger">⚡ Start Brute‑Force</button>
                </form>
                <hr />
                <div className="status-area">
                  <div className="status-row">
                    <span>Status: <span className={`badge ${bfStatus}`}>{bfStatus}</span></span>
                    <span>Task: {bfTaskId || '-'}</span>
                    <span>Progress: {bfProgress.processed}/{bfProgress.total}</span>
                  </div>
                  {bfFound !== null && (
                    <div className="result-box found">
                      Found password: <strong>{bfFound || 'None'}</strong>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        /* Global reset & base */
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          background: #0d1117;
          color: #c9d1d9;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .container {
          max-width: 900px;
          width: 100%;
        }

        .card {
          background: #161b22;
          border: 1px solid #30363d;
          border-radius: 16px;
          padding: 30px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.6);
        }

        h1 {
          text-align: center;
          font-size: 2.2rem;
          color: #f0f6fc;
          margin-bottom: 0.2rem;
        }
        .subtitle {
          text-align: center;
          color: #8b949e;
          margin-bottom: 1.5rem;
        }

        /* Tabs */
        .tabs {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
          border-bottom: 1px solid #30363d;
          padding-bottom: 10px;
        }
        .tabs button {
          flex: 1;
          padding: 12px;
          background: transparent;
          border: none;
          color: #8b949e;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          border-radius: 8px;
          transition: all 0.2s;
          letter-spacing: 0.5px;
        }
        .tabs button:hover {
          background: #1c2333;
          color: #c9d1d9;
        }
        .tabs button.active {
          background: #238636;
          color: #fff;
          box-shadow: 0 4px 12px rgba(35,134,54,0.3);
        }

        /* Forms */
        .form-group {
          margin-bottom: 16px;
        }
        .form-group label {
          display: block;
          margin-bottom: 6px;
          font-weight: 500;
          color: #c9d1d9;
        }
        .form-group input {
          width: 100%;
          padding: 12px 14px;
          background: #0d1117;
          border: 1px solid #30363d;
          border-radius: 8px;
          color: #c9d1d9;
          font-size: 1rem;
          transition: border 0.2s;
        }
        .form-group input:focus {
          outline: none;
          border-color: #58a6ff;
        }
        .form-row {
          display: flex;
          gap: 16px;
        }
        .form-row .form-group {
          flex: 1;
        }

        /* Buttons */
        .btn {
          width: 100%;
          padding: 14px;
          border: none;
          border-radius: 8px;
          font-size: 1.1rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s, transform 0.1s;
        }
        .btn:active { transform: scale(0.98); }
        .btn-primary {
          background: #238636;
          color: #fff;
        }
        .btn-primary:hover {
          background: #2ea043;
        }
        .btn-danger {
          background: #da3633;
          color: #fff;
        }
        .btn-danger:hover {
          background: #f85149;
        }

        hr {
          border: none;
          border-top: 1px solid #30363d;
          margin: 24px 0;
        }

        /* Status */
        .status-area {
          margin-top: 10px;
        }
        .status-row {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #8b949e;
          font-size: 0.95rem;
          margin-bottom: 12px;
        }
        .badge {
          display: inline-block;
          padding: 2px 12px;
          border-radius: 20px;
          font-weight: 600;
          text-transform: capitalize;
          color: #fff;
        }
        .badge.idle { background: #8b949e; }
        .badge.pending { background: #f0883e; }
        .badge.running { background: #58a6ff; }
        .badge.completed { background: #238636; }
        .badge.failed { background: #da3633; }

        .result-box {
          background: #0d1117;
          border: 1px solid #30363d;
          border-radius: 8px;
          padding: 16px;
          max-height: 300px;
          overflow: auto;
          font-size: 0.9rem;
          white-space: pre-wrap;
          word-break: break-all;
        }
        .result-box.found {
          border-color: #238636;
          background: #0d1a0d;
          color: #7ee787;
        }

        /* Disclaimer Overlay */
        .disclaimer-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.92);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 20px;
          backdrop-filter: blur(6px);
        }
        .disclaimer-box {
          background: #161b22;
          border: 2px solid #f0883e;
          border-radius: 20px;
          padding: 40px;
          max-width: 700px;
          width: 100%;
          text-align: center;
          animation: fadeIn 0.4s ease;
        }
        .disclaimer-box h1 {
          color: #f0883e;
          font-size: 2rem;
          margin-bottom: 16px;
        }
        .disclaimer-box p {
          font-size: 1.1rem;
          line-height: 1.6;
          color: #c9d1d9;
          margin-bottom: 16px;
        }
        .disclaimer-box .countdown {
          font-size: 3.5rem;
          font-weight: 700;
          color: #58a6ff;
          margin: 20px 0;
        }
        .accept-btn {
          background: #238636;
          border: none;
          padding: 12px 36px;
          border-radius: 30px;
          color: #fff;
          font-size: 1.2rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s, transform 0.1s;
        }
        .accept-btn:hover {
          background: #2ea043;
          transform: scale(1.02);
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }

        /* Responsive */
        @media (max-width: 600px) {
          .form-row { flex-direction: column; gap: 0; }
          .card { padding: 20px; }
          .tabs button { font-size: 0.9rem; padding: 10px; }
          .disclaimer-box { padding: 24px; }
        }
      `}</style>
    </div>
  );
}