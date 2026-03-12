import React from 'react';
import { BarChart3, TrendingUp, PieChart } from 'lucide-react';

const SimpleAnalytics: React.FC = () => {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-600 mt-2">Deep insights and survey analytics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <TrendingUp className="h-5 w-5 mr-2 text-blue-500" />
            Engagement Trends
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Overall Engagement</span>
              <span className="font-semibold text-green-600">+12%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{width: '78%'}}></div>
            </div>
            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>Jan 2024</span>
              <span>Current: 78%</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <PieChart className="h-5 w-5 mr-2 text-purple-500" />
            Response Distribution
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-400 rounded-full mr-2"></div>
                <span className="text-gray-600">Positive</span>
              </div>
              <span className="font-semibold">65%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-yellow-400 rounded-full mr-2"></div>
                <span className="text-gray-600">Neutral</span>
              </div>
              <span className="font-semibold">25%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-red-400 rounded-full mr-2"></div>
                <span className="text-gray-600">Negative</span>
              </div>
              <span className="font-semibold">10%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BarChart3 className="h-5 w-5 mr-2 text-green-500" />
          Key Metrics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">4.2</div>
            <div className="text-gray-600">Average Satisfaction</div>
            <div className="text-sm text-green-600 mt-1">↗ +0.3 from last quarter</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">89%</div>
            <div className="text-gray-600">Response Rate</div>
            <div className="text-sm text-green-600 mt-1">↗ +5% from last quarter</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">7.8</div>
            <div className="text-gray-600">Engagement Score</div>
            <div className="text-sm text-green-600 mt-1">↗ +0.8 from last quarter</div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Insights</h3>
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-400">
            <p className="text-blue-800 font-medium">High engagement in Engineering teams</p>
            <p className="text-blue-600 text-sm mt-1">Engineering teams show 15% higher engagement than average</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-400">
            <p className="text-green-800 font-medium">Improved work-life balance scores</p>
            <p className="text-green-600 text-sm mt-1">Work-life balance scores increased by 12% this quarter</p>
          </div>
          <div className="p-4 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
            <p className="text-yellow-800 font-medium">Career development opportunities</p>
            <p className="text-yellow-600 text-sm mt-1">Employees requesting more career development resources</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export { SimpleAnalytics };