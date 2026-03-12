import React from 'react';
import { SurveyBuilder as SurveyBuilderComponent } from '@/components/survey/SurveyBuilder';

export const SurveyBuilder: React.FC = () => {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Survey Builder</h1>
        <p className="text-gray-600 mt-2">Create and manage surveys with advanced analytics</p>
      </div>
      <SurveyBuilderComponent />
    </div>
  );
};