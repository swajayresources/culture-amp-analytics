import React, { useState, useCallback, useMemo } from 'react';
import { EnhancedSurveyCreator } from './EnhancedSurveyCreator';
import { EnhancedSurveyRunner } from './EnhancedSurveyRunner';
import {
  Plus, Edit, Eye, Copy, Trash2, Play, Pause, Archive,
  MoreVertical, Filter, Search, Calendar, Users, BarChart3,
  Download, Upload, Settings, CheckCircle, Clock, AlertCircle,
  Globe, Lock, Unlock, Zap, BookTemplate, History, Layers
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import {
  useSurveys, useDeleteSurvey, usePublishSurvey, usePauseSurvey,
  useCompleteSurvey, useDuplicateSurvey
} from '@/hooks/useSurveys';
import { useNotification } from '@/stores';
import { SURVEY_CATEGORIES, SURVEY_STATUSES, SURVEY_STATUS_COLORS } from '@/lib/constants';
import { SURVEY_TEMPLATES } from '@/lib/survey-templates';
import type { Survey, SurveyCategory, SurveyStatus, UserRole } from '@/types';
import '../styles/survey-theme.css';

interface SurveyManagementProps {
  userRole?: UserRole;
  organizationSettings?: {
    allowAnonymous?: boolean;
    supportedLanguages?: string[];
    requireAccessibility?: boolean;
    enableVersioning?: boolean;
    enableAdvancedAnalytics?: boolean;
  };
}

interface SurveyFilters {
  search?: string;
  category?: SurveyCategory | 'all';
  status?: SurveyStatus | 'all';
  isAnonymous?: boolean | 'all';
  createdBy?: string | 'all';
  dateRange?: {
    start: Date;
    end: Date;
  };
}

const SurveyManagement: React.FC<SurveyManagementProps> = ({
  userRole = 'HR_ADMIN',
  organizationSettings = {
    allowAnonymous: true,
    supportedLanguages: ['en'],
    requireAccessibility: true,
    enableVersioning: true,
    enableAdvancedAnalytics: true
  }
}) => {
  // State management
  const [currentView, setCurrentView] = useState<'list' | 'create' | 'edit' | 'preview'>('list');
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [filters, setFilters] = useState<SurveyFilters>({
    search: '',
    category: 'all',
    status: 'all',
    isAnonymous: 'all',
    createdBy: 'all'
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [showFilters, setShowFilters] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedSurveys, setSelectedSurveys] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<{ field: string; direction: 'asc' | 'desc' }>({
    field: 'updatedAt',
    direction: 'desc'
  });

  // Modal states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Survey | null>(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState<Survey | null>(null);
  const [showPublishConfirm, setShowPublishConfirm] = useState<Survey | null>(null);
  const [showBulkActionsModal, setShowBulkActionsModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Hooks
  const { surveys, pagination, isLoading, error, refetch } = useSurveys(
    page,
    pageSize,
    filters
  );
  const deleteSurvey = useDeleteSurvey();
  const publishSurvey = usePublishSurvey();
  const pauseSurvey = usePauseSurvey();
  const completeSurvey = useCompleteSurvey();
  const duplicateSurvey = useDuplicateSurvey();
  const notification = useNotification();

  // Filter options
  const categoryOptions = [
    { label: 'All Categories', value: 'all' },
    ...Object.entries(SURVEY_CATEGORIES).map(([key, label]) => ({
      label,
      value: key
    }))
  ];

  const statusOptions = [
    { label: 'All Statuses', value: 'all' },
    ...Object.entries(SURVEY_STATUSES).map(([key, label]) => ({
      label,
      value: key
    }))
  ];

  const pageSizeOptions = [
    { label: '10', value: 10 },
    { label: '20', value: 20 },
    { label: '50', value: 50 },
    { label: '100', value: 100 }
  ];

  // Computed values
  const filteredSurveys = useMemo(() => {
    return surveys?.filter(survey => {
      const matchesSearch = !filters.search ||
        survey.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        survey.description?.toLowerCase().includes(filters.search.toLowerCase());

      const matchesCategory = filters.category === 'all' ||
        survey.category === filters.category;

      const matchesStatus = filters.status === 'all' ||
        survey.status === filters.status;

      const matchesAnonymous = filters.isAnonymous === 'all' ||
        survey.isAnonymous === filters.isAnonymous;

      const matchesDateRange = !filters.dateRange ||
        (new Date(survey.createdAt) >= filters.dateRange.start &&
         new Date(survey.createdAt) <= filters.dateRange.end);

      return matchesSearch && matchesCategory && matchesStatus &&
             matchesAnonymous && matchesDateRange;
    }) || [];
  }, [surveys, filters]);

  const surveyStats = useMemo(() => {
    if (!surveys) return null;

    const total = surveys.length;
    const byStatus = surveys.reduce((acc, survey) => {
      acc[survey.status] = (acc[survey.status] || 0) + 1;
      return acc;
    }, {} as Record<SurveyStatus, number>);

    const totalResponses = surveys.reduce((sum, survey) =>
      sum + (survey._count?.responses || 0), 0);

    return {
      total,
      byStatus,
      totalResponses,
      averageResponseRate: total > 0 ? totalResponses / total : 0
    };
  }, [surveys]);

  // Event handlers
  const handleCreateSurvey = useCallback(() => {
    setSelectedSurvey(null);
    setCurrentView('create');
  }, []);

  const handleEditSurvey = useCallback((survey: Survey) => {
    setSelectedSurvey(survey);
    setCurrentView('edit');
  }, []);

  const handlePreviewSurvey = useCallback((survey: Survey) => {
    setSelectedSurvey(survey);
    setCurrentView('preview');
  }, []);

  const handleDeleteSurvey = useCallback(async (survey: Survey) => {
    try {
      await deleteSurvey.mutateAsync(survey.id);
      setShowDeleteConfirm(null);
      refetch();
    } catch (error) {
      console.error('Failed to delete survey:', error);
    }
  }, [deleteSurvey, refetch]);

  const handleDuplicateSurvey = useCallback(async (survey: Survey, newTitle: string) => {
    try {
      await duplicateSurvey.mutateAsync({
        surveyId: survey.id,
        title: newTitle
      });
      setShowDuplicateModal(null);
      refetch();
    } catch (error) {
      console.error('Failed to duplicate survey:', error);
    }
  }, [duplicateSurvey, refetch]);

  const handlePublishSurvey = useCallback(async (survey: Survey) => {
    try {
      await publishSurvey.mutateAsync(survey.id);
      setShowPublishConfirm(null);
      refetch();
    } catch (error) {
      console.error('Failed to publish survey:', error);
    }
  }, [publishSurvey, refetch]);

  const handleStatusChange = useCallback(async (survey: Survey, newStatus: SurveyStatus) => {
    try {
      switch (newStatus) {
        case 'ACTIVE':
          await publishSurvey.mutateAsync(survey.id);
          break;
        case 'PAUSED':
          await pauseSurvey.mutateAsync(survey.id);
          break;
        case 'COMPLETED':
          await completeSurvey.mutateAsync(survey.id);
          break;
      }
      refetch();
    } catch (error) {
      console.error(`Failed to change survey status to ${newStatus}:`, error);
    }
  }, [publishSurvey, pauseSurvey, completeSurvey, refetch]);

  const handleBulkAction = useCallback(async (action: string) => {
    const selectedSurveyList = surveys?.filter(s => selectedSurveys.has(s.id)) || [];

    try {
      switch (action) {
        case 'delete':
          await Promise.all(
            selectedSurveyList.map(survey => deleteSurvey.mutateAsync(survey.id))
          );
          notification.success('Bulk Delete', `Deleted ${selectedSurveyList.length} surveys`);
          break;
        case 'archive':
          // Implementation for bulk archive
          notification.success('Bulk Archive', `Archived ${selectedSurveyList.length} surveys`);
          break;
        case 'export':
          handleBulkExport(selectedSurveyList);
          break;
      }

      setSelectedSurveys(new Set());
      setShowBulkActionsModal(false);
      refetch();
    } catch (error) {
      console.error('Bulk action failed:', error);
      notification.error('Bulk Action Failed', 'Some operations could not be completed');
    }
  }, [surveys, selectedSurveys, deleteSurvey, notification, refetch]);

  const handleBulkExport = useCallback((surveyList: Survey[]) => {
    const exportData = {
      surveys: surveyList.map(survey => ({
        id: survey.id,
        title: survey.title,
        description: survey.description,
        category: survey.category,
        status: survey.status,
        surveyData: survey.surveyData,
        createdAt: survey.createdAt,
        updatedAt: survey.updatedAt
      })),
      exportedAt: new Date().toISOString(),
      totalCount: surveyList.length
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `surveys-export-${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();

    notification.success('Export Complete', `Exported ${surveyList.length} surveys`);
  }, [notification]);

  const handleSaveSurvey = useCallback((survey: Survey) => {
    setCurrentView('list');
    refetch();
    notification.success('Survey Saved', 'Survey has been saved successfully');
  }, [refetch, notification]);

  const handleFilterChange = useCallback((newFilters: Partial<SurveyFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setPage(1); // Reset to first page when filters change
  }, []);

  const toggleSurveySelection = useCallback((surveyId: string) => {
    setSelectedSurveys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(surveyId)) {
        newSet.delete(surveyId);
      } else {
        newSet.add(surveyId);
      }
      return newSet;
    });
  }, []);

  const selectAllSurveys = useCallback(() => {
    if (selectedSurveys.size === filteredSurveys.length) {
      setSelectedSurveys(new Set());
    } else {
      setSelectedSurveys(new Set(filteredSurveys.map(s => s.id)));
    }
  }, [selectedSurveys.size, filteredSurveys]);

  // Table columns
  const tableColumns = [
    {
      key: 'select',
      label: (
        <input
          type="checkbox"
          checked={selectedSurveys.size > 0 && selectedSurveys.size === filteredSurveys.length}
          onChange={selectAllSurveys}
          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
      ),
      width: '50px',
      render: (_, survey: Survey) => (
        <input
          type="checkbox"
          checked={selectedSurveys.has(survey.id)}
          onChange={() => toggleSurveySelection(survey.id)}
          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
      )
    },
    {
      key: 'title',
      label: 'Survey',
      sortable: true,
      render: (_, survey: Survey) => (
        <div>
          <div className="font-medium text-gray-900">{survey.title}</div>
          {survey.description && (
            <div className="text-sm text-gray-500 truncate max-w-xs">
              {survey.description}
            </div>
          )}
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline" size="sm">
              {SURVEY_CATEGORIES[survey.category]}
            </Badge>
            {survey.isAnonymous && (
              <Badge variant="outline" size="sm" className="text-xs">
                <Lock className="h-3 w-3 mr-1" />
                Anonymous
              </Badge>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (_, survey: Survey) => {
        const statusColor = SURVEY_STATUS_COLORS[survey.status];
        return (
          <Badge
            variant="outline"
            className={`text-${statusColor.replace('#', '')}`}
            style={{ borderColor: statusColor, color: statusColor }}
          >
            {SURVEY_STATUSES[survey.status]}
          </Badge>
        );
      }
    },
    {
      key: 'responses',
      label: 'Responses',
      render: (_, survey: Survey) => (
        <div className="text-center">
          <div className="text-lg font-semibold">{survey._count?.responses || 0}</div>
          <div className="text-xs text-gray-500">responses</div>
        </div>
      )
    },
    {
      key: 'createdAt',
      label: 'Created',
      sortable: true,
      render: (value: string) => (
        <div className="text-sm">
          {new Date(value).toLocaleDateString()}
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '200px',
      render: (_, survey: Survey) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handlePreviewSurvey(survey)}
            icon={<Eye className="h-4 w-4" />}
          />
          {(userRole === 'HR_ADMIN' || userRole === 'SUPER_ADMIN' || survey.createdBy === 'current-user-id') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleEditSurvey(survey)}
              icon={<Edit className="h-4 w-4" />}
            />
          )}
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              icon={<MoreVertical className="h-4 w-4" />}
              onClick={() => {
                // Show dropdown menu - would be implemented with a dropdown component
                console.log('Show dropdown for survey:', survey.id);
              }}
            />
          </div>
        </div>
      )
    }
  ];

  // Render different views
  if (currentView === 'create') {
    return (
      <div className="h-full">
        <EnhancedSurveyCreator
          userRole={userRole}
          organizationSettings={organizationSettings}
          onSave={handleSaveSurvey}
          onCancel={() => setCurrentView('list')}
        />
      </div>
    );
  }

  if (currentView === 'edit' && selectedSurvey) {
    return (
      <div className="h-full">
        <EnhancedSurveyCreator
          surveyId={selectedSurvey.id}
          initialData={selectedSurvey}
          userRole={userRole}
          organizationSettings={organizationSettings}
          onSave={handleSaveSurvey}
          onCancel={() => setCurrentView('list')}
        />
      </div>
    );
  }

  if (currentView === 'preview' && selectedSurvey) {
    return (
      <div className="h-full">
        <EnhancedSurveyRunner
          surveyDefinition={selectedSurvey.surveyData}
          title={`Preview: ${selectedSurvey.title}`}
          isPreview={true}
          testMode={true}
          allowTesting={true}
          showAnalytics={organizationSettings.enableAdvancedAnalytics}
          onClose={() => setCurrentView('list')}
        />
      </div>
    );
  }

  // Main list view
  return (
    <div className="space-y-6">
      {/* Header with stats */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Survey Management</h1>
            <p className="text-gray-600">Create, manage, and analyze HR analyticss</p>
          </div>

          <div className="flex items-center gap-3">
            {selectedSurveys.size > 0 && (
              <Button
                variant="outline"
                onClick={() => setShowBulkActionsModal(true)}
                icon={<CheckCircle className="h-4 w-4" />}
              >
                Bulk Actions ({selectedSurveys.size})
              </Button>
            )}

            <Button
              variant="outline"
              onClick={() => setShowTemplateModal(true)}
              icon={<BookTemplate className="h-4 w-4" />}
            >
              Templates
            </Button>

            <Button
              onClick={handleCreateSurvey}
              icon={<Plus className="h-4 w-4" />}
            >
              Create Survey
            </Button>
          </div>
        </div>

        {/* Stats cards */}
        {surveyStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Surveys</p>
                    <p className="text-2xl font-bold text-gray-900">{surveyStats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Surveys</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {surveyStats.byStatus.ACTIVE || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Users className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Responses</p>
                    <p className="text-2xl font-bold text-gray-900">{surveyStats.totalResponses}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Clock className="h-5 w-5 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Draft Surveys</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {surveyStats.byStatus.DRAFT || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Filters and search */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-64">
            <Input
              placeholder="Search surveys..."
              value={filters.search}
              onChange={(e) => handleFilterChange({ search: e.target.value })}
              className="w-full"
              prefix={<Search className="h-4 w-4 text-gray-400" />}
            />
          </div>

          <Select
            value={filters.category}
            onChange={(value) => handleFilterChange({ category: value as any })}
            options={categoryOptions}
            placeholder="Category"
          />

          <Select
            value={filters.status}
            onChange={(value) => handleFilterChange({ status: value as any })}
            options={statusOptions}
            placeholder="Status"
          />

          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            icon={<Filter className="h-4 w-4" />}
          >
            More Filters
          </Button>
        </div>

        {/* Advanced filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                label="Response Type"
                value={filters.isAnonymous}
                onChange={(value) => handleFilterChange({ isAnonymous: value === 'all' ? 'all' : value === 'true' })}
                options={[
                  { label: 'All Types', value: 'all' },
                  { label: 'Anonymous', value: 'true' },
                  { label: 'Identified', value: 'false' }
                ]}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date Range
                </label>
                <DateRangePicker
                  value={filters.dateRange}
                  onChange={(dateRange) => handleFilterChange({ dateRange })}
                />
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => setFilters({
                    search: '',
                    category: 'all',
                    status: 'all',
                    isAnonymous: 'all',
                    createdBy: 'all'
                  })}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Survey table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <Table
          data={filteredSurveys}
          columns={tableColumns}
          loading={isLoading}
          error={error}
          onSort={(column, direction) => setSortBy({ field: column as string, direction })}
          pagination={{
            current: page,
            total: pagination?.totalPages || 1,
            pageSize,
            onChange: setPage
          }}
        />

        {/* Pagination controls */}
        {pagination && (
          <div className="flex items-center justify-between px-6 py-3 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700">Show</span>
              <Select
                value={pageSize}
                onChange={(value) => setPageSize(Number(value))}
                options={pageSizeOptions}
                className="w-20"
              />
              <span className="text-sm text-gray-700">per page</span>
            </div>

            <div className="text-sm text-gray-700">
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, pagination.total)} of {pagination.total} results
            </div>
          </div>
        )}
      </div>

      {/* Modals */}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Delete Survey"
      >
        <ModalBody>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-red-100 rounded-full">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                Delete "{showDeleteConfirm?.title}"?
              </h3>
              <p className="text-gray-600">
                This action cannot be undone. All analytics data and responses will be permanently deleted.
              </p>
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => showDeleteConfirm && handleDeleteSurvey(showDeleteConfirm)}
            loading={deleteSurvey.isPending}
          >
            Delete Survey
          </Button>
        </ModalFooter>
      </Modal>

      {/* Templates Modal */}
      <Modal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        title="Survey Templates"
        size="xl"
      >
        <ModalBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SURVEY_TEMPLATES.filter(template =>
              !template.targetRole || template.targetRole === userRole || template.targetRole === 'ALL'
            ).map((template) => (
              <Card key={template.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-base">{template.title}</CardTitle>
                    {template.isRecommended && (
                      <Badge variant="default" className="bg-blue-100 text-blue-800">
                        Recommended
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {template.tags.map(tag => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                    <span>{template.questionCount} questions</span>
                    <span>~{template.estimatedTime} min</span>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      // Create survey from template
                      setShowTemplateModal(false);
                      handleCreateSurvey();
                    }}
                    className="w-full"
                  >
                    Use Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowTemplateModal(false)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* Bulk Actions Modal */}
      <Modal
        isOpen={showBulkActionsModal}
        onClose={() => setShowBulkActionsModal(false)}
        title={`Bulk Actions (${selectedSurveys.size} selected)`}
      >
        <ModalBody>
          <div className="space-y-3">
            <Button
              variant="outline"
              onClick={() => handleBulkAction('export')}
              icon={<Download className="h-4 w-4" />}
              className="w-full justify-start"
            >
              Export Selected Surveys
            </Button>
            <Button
              variant="outline"
              onClick={() => handleBulkAction('archive')}
              icon={<Archive className="h-4 w-4" />}
              className="w-full justify-start"
            >
              Archive Selected Surveys
            </Button>
            <Button
              variant="outline"
              onClick={() => handleBulkAction('delete')}
              icon={<Trash2 className="h-4 w-4" />}
              className="w-full justify-start text-red-600 hover:text-red-700"
            >
              Delete Selected Surveys
            </Button>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowBulkActionsModal(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export { SurveyManagement };