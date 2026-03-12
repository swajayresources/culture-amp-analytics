import React from 'react';
import { BarChart3, FileText, Users, TrendingUp, Activity } from 'lucide-react';

const SimpleDashboard: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Culture Amp Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Employee engagement insights and analytics</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Surveys</p>
                <p className="text-2xl font-bold text-gray-900">24</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
            <p className="text-xs text-green-600 mt-2 font-medium">↗ +12% from last month</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Surveys</p>
                <p className="text-2xl font-bold text-gray-900">8</p>
              </div>
              <BarChart3 className="h-8 w-8 text-green-500" />
            </div>
            <p className="text-xs text-green-600 mt-2 font-medium">↗ +5% from last week</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Responses</p>
                <p className="text-2xl font-bold text-gray-900">1,247</p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
            <p className="text-xs text-green-600 mt-2 font-medium">↗ +18% from last month</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                <p className="text-2xl font-bold text-gray-900">85.3%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-yellow-500" />
            </div>
            <p className="text-xs text-green-600 mt-2 font-medium">↗ +3% from last month</p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-blue-600" />
                Engagement Trends
              </h3>
              <span className="text-sm text-gray-500">Last 6 months</span>
            </div>
            <div className="h-72 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg flex items-center justify-center border border-blue-200">
              <div className="text-center">
                <TrendingUp className="h-12 w-12 text-blue-500 mx-auto mb-2" />
                <p className="text-blue-700 font-medium">Engagement trending upward</p>
                <p className="text-sm text-blue-600">8.6 score this month</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-purple-600" />
                Survey Categories
              </h3>
              <span className="text-sm text-gray-500">Distribution</span>
            </div>
            <div className="h-72 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg flex items-center justify-center border border-purple-200">
              <div className="text-center">
                <Activity className="h-12 w-12 text-purple-500 mx-auto mb-4" />
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-purple-700">Engagement</span>
                    <span className="font-medium text-purple-800">35%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-green-700">Satisfaction</span>
                    <span className="font-medium text-green-800">28%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-yellow-700">Culture</span>
                    <span className="font-medium text-yellow-800">18%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Response Volume */}
        <div className="bg-white p-6 rounded-lg shadow-sm border mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <BarChart3 className="h-5 w-5 mr-2 text-green-600" />
              Response Volume
            </h3>
            <span className="text-sm text-gray-500">Monthly responses</span>
          </div>
          <div className="h-64 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg flex items-center justify-center border border-green-200">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="h-8 bg-green-200 rounded mb-1"></div>
                  <span className="text-green-700">Jan</span>
                </div>
                <div className="text-center">
                  <div className="h-12 bg-green-300 rounded mb-1"></div>
                  <span className="text-green-700">Feb</span>
                </div>
                <div className="text-center">
                  <div className="h-10 bg-green-400 rounded mb-1"></div>
                  <span className="text-green-700">Mar</span>
                </div>
              </div>
              <p className="text-green-700 font-medium mt-2">1,247 total responses</p>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <div>
                <p className="font-medium text-gray-900">Frontend</p>
                <p className="text-sm text-gray-600">Running on localhost:3009</p>
              </div>
            </div>
            <div className="flex items-center p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <div>
                <p className="font-medium text-gray-900">Backend</p>
                <p className="text-sm text-gray-600">Connected</p>
              </div>
            </div>
            <div className="flex items-center p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <div>
                <p className="font-medium text-gray-900">Navigation</p>
                <p className="text-sm text-gray-600">React Router working</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export { SimpleDashboard };