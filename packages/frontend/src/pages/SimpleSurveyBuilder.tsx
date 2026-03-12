import React, { useState } from 'react';
import { Plus, Settings, Eye, Save } from 'lucide-react';

const SimpleSurveyBuilder: React.FC = () => {
  const [questions, setQuestions] = useState([
    { id: 1, type: 'text', question: 'How satisfied are you with your current role?' },
    { id: 2, type: 'rating', question: 'Rate your work-life balance (1-10)' }
  ]);

  const addQuestion = () => {
    const newQuestion = {
      id: questions.length + 1,
      type: 'text',
      question: 'New question'
    };
    setQuestions([...questions, newQuestion]);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Survey Builder</h1>
        <p className="text-gray-600 mt-2">Create and manage employee surveys</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-lg shadow border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Survey Questions</h3>
              <button
                onClick={addQuestion}
                className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </button>
            </div>

            <div className="space-y-4">
              {questions.map((question, index) => (
                <div key={question.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">Question {index + 1}</span>
                    <div className="flex items-center space-x-2">
                      <select className="px-2 py-1 border rounded text-sm">
                        <option value="text">Text</option>
                        <option value="rating">Rating</option>
                        <option value="multiple">Multiple Choice</option>
                      </select>
                      <button className="p-1 text-gray-400 hover:text-gray-600">
                        <Settings className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={question.question}
                    className="w-full p-2 border rounded-lg"
                    placeholder="Enter your question"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Survey Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Survey Title</label>
                <input
                  type="text"
                  placeholder="Employee Satisfaction Survey"
                  className="w-full p-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select className="w-full p-2 border rounded-lg">
                  <option>Employee Satisfaction</option>
                  <option>Engagement</option>
                  <option>Training Feedback</option>
                  <option>Exit Interview</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  className="w-full p-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  className="w-full p-2 border rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </button>
              <button className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </button>
              <button className="w-full flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                Publish Survey
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Surveys</h3>
            <div className="space-y-3">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-medium text-gray-900 text-sm">Q4 Employee Survey</p>
                <p className="text-xs text-gray-600">Active • 124 responses</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-medium text-gray-900 text-sm">Team Culture Check</p>
                <p className="text-xs text-gray-600">Draft • 0 responses</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-medium text-gray-900 text-sm">Training Feedback</p>
                <p className="text-xs text-gray-600">Completed • 89 responses</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2">Survey Tips</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Keep questions clear and concise</li>
              <li>• Use rating scales for measurable feedback</li>
              <li>• Include open-ended questions for insights</li>
              <li>• Test your survey before publishing</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export { SimpleSurveyBuilder };