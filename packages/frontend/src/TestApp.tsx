import React from 'react';

function TestApp() {
  return (
    <div style={{
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f0f0f0',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: '#333', fontSize: '2rem' }}>
        🎉 Culture Amp Analytics Dashboard
      </h1>
      <p style={{ color: '#666', fontSize: '1.2rem', marginBottom: '2rem' }}>
        React app is working! No white screen anymore.
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ color: '#2563eb', marginTop: 0 }}>📊 Dashboard</h2>
          <p>Welcome to your analytics dashboard</p>
          <button style={{
            backgroundColor: '#3b82f6',
            color: 'white',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            View Analytics
          </button>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ color: '#059669', marginTop: 0 }}>🔧 Survey Builder</h2>
          <p>Create and manage employee surveys</p>
          <button style={{
            backgroundColor: '#10b981',
            color: 'white',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            Build Survey
          </button>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ color: '#dc2626', marginTop: 0 }}>📈 Analytics</h2>
          <p>Deep insights and analytics</p>
          <button style={{
            backgroundColor: '#ef4444',
            color: 'white',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            View Insights
          </button>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ color: '#7c3aed', marginTop: 0 }}>📋 Reports</h2>
          <p>Generate comprehensive reports</p>
          <button style={{
            backgroundColor: '#8b5cf6',
            color: 'white',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            Create Report
          </button>
        </div>
      </div>

      <div style={{
        marginTop: '2rem',
        padding: '1rem',
        backgroundColor: '#dbeafe',
        borderRadius: '8px',
        border: '1px solid #93c5fd'
      }}>
        <h3 style={{ color: '#1e40af', marginTop: 0 }}>✅ Status</h3>
        <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
          <li>✅ React App Running</li>
          <li>✅ Vite Dev Server Working</li>
          <li>✅ No White Screen</li>
          <li>✅ Components Rendering</li>
          <li>⚠️ Backend needs database setup</li>
        </ul>
      </div>
    </div>
  );
}

export default TestApp;