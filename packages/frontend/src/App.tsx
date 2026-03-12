import { Routes, Route, Navigate } from 'react-router-dom';
import { SimpleLayout } from '@/components/layout/SimpleLayout';
import { SimpleDashboard } from '@/pages/SimpleDashboard';
import { SimpleSurveyBuilder } from '@/pages/SimpleSurveyBuilder';
import { SimpleAnalytics } from '@/pages/SimpleAnalytics';
import { SimpleReports } from '@/pages/SimpleReports';

function App() {
  return (
    <SimpleLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<SimpleDashboard />} />
        <Route path="/surveys" element={<SimpleSurveyBuilder />} />
        <Route path="/analytics" element={<SimpleAnalytics />} />
        <Route path="/reports" element={<SimpleReports />} />
      </Routes>
    </SimpleLayout>
  );
}

export default App;