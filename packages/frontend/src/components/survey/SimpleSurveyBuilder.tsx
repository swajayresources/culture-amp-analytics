import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Plus, Edit, Eye, BarChart3 } from 'lucide-react';

export const SimpleSurveyBuilder: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Survey Builder</h2>
          <p className="text-gray-600 mt-1">Create and manage employee engagement surveys</p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          New Survey
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Employee Satisfaction Survey</h3>
            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">Active</span>
          </div>
          <p className="text-gray-600 mb-4">Quarterly employee satisfaction and engagement survey with 25 questions.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              <Edit className="h-3 w-3 mr-1" />
              Edit
            </Button>
            <Button size="sm" variant="outline">
              <Eye className="h-3 w-3 mr-1" />
              Preview
            </Button>
            <Button size="sm" variant="outline">
              <BarChart3 className="h-3 w-3 mr-1" />
              Results
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Manager Feedback Survey</h3>
            <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">Draft</span>
          </div>
          <p className="text-gray-600 mb-4">360-degree feedback survey for management effectiveness evaluation.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              <Edit className="h-3 w-3 mr-1" />
              Edit
            </Button>
            <Button size="sm" variant="outline">
              <Eye className="h-3 w-3 mr-1" />
              Preview
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Onboarding Experience</h3>
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Scheduled</span>
          </div>
          <p className="text-gray-600 mb-4">New employee onboarding experience feedback survey.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              <Edit className="h-3 w-3 mr-1" />
              Edit
            </Button>
            <Button size="sm" variant="outline">
              <Eye className="h-3 w-3 mr-1" />
              Preview
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Quick Survey Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
            <h4 className="font-medium mb-2">Employee Engagement</h4>
            <p className="text-sm text-gray-600 mb-3">Standard engagement survey template</p>
            <Button size="sm" variant="outline">Use Template</Button>
          </div>
          <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
            <h4 className="font-medium mb-2">Exit Interview</h4>
            <p className="text-sm text-gray-600 mb-3">Comprehensive exit interview questions</p>
            <Button size="sm" variant="outline">Use Template</Button>
          </div>
          <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
            <h4 className="font-medium mb-2">Team Feedback</h4>
            <p className="text-sm text-gray-600 mb-3">Team collaboration and feedback survey</p>
            <Button size="sm" variant="outline">Use Template</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};