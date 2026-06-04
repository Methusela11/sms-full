from django.urls import path
from . import views

urlpatterns = [
    # Class Stream URLs
    path('class-streams/', views.ClassStreamListCreateView.as_view(), name='class-stream-list'),
    path('class-streams/<int:pk>/', views.ClassStreamDetailView.as_view(), name='class-stream-detail'),

    # Subject URLs
    path('subjects/', views.SubjectListCreateView.as_view(), name='subject-list'),
    path('subjects/<int:pk>/', views.SubjectDetailView.as_view(), name='subject-detail'),

    # Student URLs
    path('students/', views.StudentListCreateView.as_view(), name='student-list'),
    path('students/<int:pk>/', views.StudentDetailView.as_view(), name='student-detail'),

    # Student Score URLs
    path('scores/', views.StudentScoreListCreateView.as_view(), name='score-list'),
    path('scores/<int:pk>/', views.StudentScoreDetailView.as_view(), name='score-detail'),

    # Results Processing URLs
    path('process-results/', views.ProcessResultsView.as_view(), name='process-results'),
    path('class-performance/', views.ClassPerformanceView.as_view(), name='class-performance'),

    # Report Generation URLs
    path('report-card/<int:student_id>/', views.GenerateReportCardView.as_view(), name='report-card'),

    # Grading Scale URLs
    path('grading-scales/', views.GradingScaleListCreateView.as_view(), name='grading-scales'),
]