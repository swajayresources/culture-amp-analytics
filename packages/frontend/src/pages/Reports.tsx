import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Download, Filter, Calendar, Settings } from 'lucide-react';
import { useNotification } from '@/stores';

export const Reports: React.FC = () => {
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const notification = useNotification();

  const handleGenerateReport = async (reportType: string) => {
    setIsGenerating(reportType);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      notification.success('Success', `${reportType} generated successfully`);

      // In a real app, this would download the file or show the report
      console.log(`Generating ${reportType} report...`);
    } catch (error) {
      notification.error('Error', `Failed to generate ${reportType}`);
    } finally {
      setIsGenerating(null);
    }
  };

  const handleFilterReport = () => {
    notification.info('Filter', 'Report filtering functionality coming soon');
  };

  const handleScheduleReport = () => {
    notification.info('Schedule', 'Report scheduling functionality coming soon');
  };
  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
            <p className="text-gray-600 mt-2">Generate and export survey reports</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleFilterReport}
              icon={<Filter className="h-4 w-4" />}
            >
              Filter Reports
            </Button>
            <Button
              variant="outline"
              onClick={handleScheduleReport}
              icon={<Calendar className="h-4 w-4" />}
            >
              Schedule Report
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Survey Results Report</h3>
          <p className="text-gray-600 mb-4">Export comprehensive survey results with analytics</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Survey Results Report')}
            loading={isGenerating === 'Survey Results Report'}
            icon={<Download className="h-4 w-4" />}
          >
            Generate Report
          </Button>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Engagement Report</h3>
          <p className="text-gray-600 mb-4">Track employee engagement metrics over time</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Engagement Report')}
            loading={isGenerating === 'Engagement Report'}
            icon={<Download className="h-4 w-4" />}
          >
            Generate Report
          </Button>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Department Comparison</h3>
          <p className="text-gray-600 mb-4">Compare survey results across departments</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Department Comparison')}
            loading={isGenerating === 'Department Comparison'}
            icon={<Download className="h-4 w-4" />}
          >
            Generate Report
          </Button>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Trend Analysis</h3>
          <p className="text-gray-600 mb-4">Analyze trends in survey responses</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Trend Analysis')}
            loading={isGenerating === 'Trend Analysis'}
            icon={<Download className="h-4 w-4" />}
          >
            Generate Report
          </Button>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Executive Summary</h3>
          <p className="text-gray-600 mb-4">High-level overview for leadership</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Executive Summary')}
            loading={isGenerating === 'Executive Summary'}
            icon={<Download className="h-4 w-4" />}
          >
            Generate Report
          </Button>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Custom Report</h3>
          <p className="text-gray-600 mb-4">Build custom reports with specific metrics</p>
          <Button
            variant="primary"
            onClick={() => handleGenerateReport('Custom Report')}
            loading={isGenerating === 'Custom Report'}
            icon={<Settings className="h-4 w-4" />}
          >
            Create Custom
          </Button>
        </Card>
      </div>
    </div>
  );
};