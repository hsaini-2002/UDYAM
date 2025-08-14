import React, { useState, useEffect } from 'react';
import './App.css';
import UdyamForm from './components/UdyamForm';
import LoadingSpinner from './components/LoadingSpinner';

function App() {
  const [formSchema, setFormSchema] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFormSchema();
  }, []);

  const fetchFormSchema = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5001/api/schema');
      const result = await response.json();
      
      if (result.success) {
        setFormSchema(result.data);
      } else {
        setError('Failed to load form schema');
      }
    } catch (err) {
      setError('Failed to connect to server. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="App">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="App">
        <div className="error-container">
          <h1>UDYAM Registration</h1>
          <div className="error-message">
            <p>❌ {error}</p>
            <button onClick={fetchFormSchema} className="retry-button">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <UdyamForm formSchema={formSchema} />
    </div>
  );
}

export default App;
