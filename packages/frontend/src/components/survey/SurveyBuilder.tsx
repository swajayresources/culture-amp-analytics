import React from 'react';
import { SimpleSurveyBuilder } from './SimpleSurveyBuilder';
import type { UserRole } from '@/types';

interface SurveyBuilderProps {
  userRole?: UserRole;
  organizationId?: string;
}

const SurveyBuilder: React.FC<SurveyBuilderProps> = ({
  userRole = 'HR_ADMIN',
  organizationId
}) => {
  return <SimpleSurveyBuilder />;
};

export { SurveyBuilder };