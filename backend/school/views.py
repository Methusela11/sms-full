from django.shortcuts import get_object_or_404
from django.db.models import Q, Sum, Avg, F, Window
from django.db.models.functions import Rank
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django.http import HttpResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from io import BytesIO
import json

from .models import ClassStream, Subject, Student, StudentScore, StudentResult, GradingScale
from .serializers import (
    ClassStreamSerializer, SubjectSerializer, StudentSerializer,
    StudentScoreSerializer, StudentResultSerializer, GradingScaleSerializer,
    StudentPerformanceSerializer
)

# Class Stream Views
class ClassStreamListCreateView(generics.ListCreateAPIView):
    queryset = ClassStream.objects.all().prefetch_related('students', 'subjects')
    serializer_class = ClassStreamSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        for stream in queryset:
            stream.total_students = stream.get_total_students()
            stream.average_performance = stream.get_average_performance()
        return queryset

class ClassStreamDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ClassStream.objects.all()
    serializer_class = ClassStreamSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.total_students = instance.get_total_students()
        instance.average_performance = instance.get_average_performance()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

# Subject Views
class SubjectListCreateView(generics.ListCreateAPIView):
    queryset = Subject.objects.all().prefetch_related('class_streams')
    serializer_class = SubjectSerializer

class SubjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Subject.objects.all()
    serializer_class = SubjectSerializer

    @action(detail=True, methods=['post'])
    def assign_to_class(self, request, pk=None):
        subject = self.get_object()
        class_stream_ids = request.data.get('class_stream_ids', [])
        class_streams = ClassStream.objects.filter(id__in=class_stream_ids)
        subject.class_streams.add(*class_streams)
        return Response({'message': 'Subjects assigned successfully'})

# Student Views
class StudentListCreateView(generics.ListCreateAPIView):
    queryset = Student.objects.all().select_related('class_stream')
    serializer_class = StudentSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        class_stream_id = self.request.query_params.get('class_stream')
        if class_stream_id:
            queryset = queryset.filter(class_stream_id=class_stream_id)
        return queryset

class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer

# Student Score Views
class StudentScoreListCreateView(generics.ListCreateAPIView):
    queryset = StudentScore.objects.all().select_related('student', 'subject')
    serializer_class = StudentScoreSerializer

    def create(self, request, *args, **kwargs):
        # Check for duplicate submission
        student_id = request.data.get('student')
        subject_id = request.data.get('subject')
        assessment_type = request.data.get('assessment_type')
        term = request.data.get('term')
        academic_year = request.data.get('academic_year')

        if StudentScore.objects.filter(
            student_id=student_id,
            subject_id=subject_id,
            assessment_type=assessment_type,
            term=term,
            academic_year=academic_year
        ).exists():
            return Response(
                {'error': 'Score already exists for this student, subject, assessment type, term, and academic year'},
                status=status.HTTP_400_BAD_REQUEST
            )

        return super().create(request, *args, **kwargs)

class StudentScoreDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = StudentScore.objects.all()
    serializer_class = StudentScoreSerializer

# Results Processing Views
class ProcessResultsView(APIView):
    def post(self, request):
        term = request.data.get('term')
        academic_year = request.data.get('academic_year')
        class_stream_id = request.data.get('class_stream_id')

        # Get students in the class stream
        students = Student.objects.filter(class_stream_id=class_stream_id) if class_stream_id else Student.objects.all()

        results_data = []

        for student in students:
            # Get all scores for the student
            scores = StudentScore.objects.filter(
                student=student,
                term=term,
                academic_year=academic_year
            )

            if not scores:
                continue

            # Calculate subject scores
            subject_scores = {}
            for score in scores:
                subject_scores[score.subject.name] = {
                    'ca_scores': [],
                    'exam_score': None
                }

            for score in scores:
                if score.assessment_type.startswith('CA'):
                    subject_scores[score.subject.name]['ca_scores'].append(float(score.score))
                elif score.assessment_type == 'EXAM':
                    subject_scores[score.subject.name]['exam_score'] = float(score.score)

            # Calculate total per subject (40% CA + 60% Exam)
            subject_totals = {}
            for subject, data in subject_scores.items():
                if data['ca_scores'] and data['exam_score'] is not None:
                    ca_total = sum(data['ca_scores']) / len(data['ca_scores'])
                    total = (ca_total * 0.4) + (data['exam_score'] * 0.6)
                    subject_totals[subject] = total
                elif data['ca_scores']:
                    subject_totals[subject] = sum(data['ca_scores']) / len(data['ca_scores'])
                elif data['exam_score'] is not None:
                    subject_totals[subject] = data['exam_score']

            # Calculate total marks and average
            total_marks = sum(subject_totals.values())
            average_score = total_marks / len(subject_totals) if subject_totals else 0

            # Get or create student result
            result, created = StudentResult.objects.update_or_create(
                student=student,
                term=term,
                academic_year=academic_year,
                defaults={
                    'total_marks': total_marks,
                    'average_score': average_score,
                }
            )

            results_data.append({
                'student_id': student.id,
                'student_name': student.full_name,
                'total_marks': total_marks,
                'average_score': average_score,
                'grade': result.grade,
                'subject_scores': subject_totals
            })

        # Calculate class positions
        sorted_results = sorted(results_data, key=lambda x: x['average_score'], reverse=True)
        for position, result in enumerate(sorted_results, 1):
            student_result = StudentResult.objects.get(
                student_id=result['student_id'],
                term=term,
                academic_year=academic_year
            )
            student_result.class_position = position
            student_result.save()

        # Calculate subject positions
        subjects = Subject.objects.all()
        for subject in subjects:
            subject_results = []
            for result in results_data:
                if subject.name in result['subject_scores']:
                    subject_results.append({
                        'student_id': result['student_id'],
                        'score': result['subject_scores'][subject.name]
                    })
            sorted_subject_results = sorted(subject_results, key=lambda x: x['score'], reverse=True)
            for position, subj_result in enumerate(sorted_subject_results, 1):
                student_result = StudentResult.objects.get(
                    student_id=subj_result['student_id'],
                    term=term,
                    academic_year=academic_year
                )
                if not student_result.subject_positions:
                    student_result.subject_positions = {}
                student_result.subject_positions[subject.name] = position
                student_result.save()

        return Response({
            'message': 'Results processed successfully',
            'results': results_data
        })

class ClassPerformanceView(APIView):
    def get(self, request):
        class_stream_id = request.query_params.get('class_stream_id')
        term = request.query_params.get('term')
        academic_year = request.query_params.get('academic_year')

        results = StudentResult.objects.filter(
            student__class_stream_id=class_stream_id,
            term=term,
            academic_year=academic_year
        ).select_related('student')

        serializer = StudentResultSerializer(results, many=True)
        return Response(serializer.data)

# PDF Report Generation
class GenerateReportCardView(APIView):
    def get(self, request, student_id):
        student = get_object_or_404(Student, id=student_id)
        term = request.query_params.get('term', 'Term 1')
        academic_year = request.query_params.get('academic_year', '2024-2025')

        try:
            result = StudentResult.objects.get(
                student=student,
                term=term,
                academic_year=academic_year
            )
        except StudentResult.DoesNotExist:
            return Response({'error': 'No results found for this student'}, status=404)

        # Get all scores
        scores = StudentScore.objects.filter(
            student=student,
            term=term,
            academic_year=academic_year
        ).select_related('subject')

        # Generate PDF
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=72)
        styles = getSampleStyleSheet()
        story = []

        # Title
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#1a237e'),
            alignment=1,
            spaceAfter=30
        )
        story.append(Paragraph("IKONEX ACADEMY", title_style))
        story.append(Paragraph(f"Student Report Card - {term} {academic_year}", styles['Heading2']))
        story.append(Spacer(1, 20))

        # Student Information
        student_data = [
            ['Admission Number:', student.admission_number],
            ['Student Name:', student.full_name],
            ['Class Stream:', student.class_stream.name],
            ['Gender:', student.get_gender_display()],
            ['Date of Birth:', student.date_of_birth.strftime('%d/%m/%Y')],
        ]

        student_table = Table(student_data, colWidths=[150, 300])
        student_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#1a237e')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ]))
        story.append(student_table)
        story.append(Spacer(1, 20))

        # Performance Summary
        summary_data = [
            ['Total Marks:', f"{result.total_marks:.2f}"],
            ['Average Score:', f"{result.average_score:.2f}%"],
            ['Grade:', result.grade],
            ['Class Position:', str(result.class_position) if result.class_position else 'N/A'],
        ]

        summary_table = Table(summary_data, colWidths=[150, 300])
        summary_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#1a237e')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(summary_table)
        story.append(Spacer(1, 20))

        # Subject Scores Table
        subject_data = [['Subject', 'CA Score', 'Exam Score', 'Total', 'Position', 'Grade']]

        for score in scores:
            ca_scores = StudentScore.objects.filter(
                student=student,
                subject=score.subject,
                assessment_type__startswith='CA',
                term=term,
                academic_year=academic_year
            )
            ca_total = sum([float(s.score) for s in ca_scores]) / len(ca_scores) if ca_scores else 0
            exam_score = StudentScore.objects.filter(
                student=student,
                subject=score.subject,
                assessment_type='EXAM',
                term=term,
                academic_year=academic_year
            ).first()

            exam_total = float(exam_score.score) if exam_score else 0
            total_score = (ca_total * 0.4) + (exam_total * 0.6)

            # Calculate grade for subject
            grading = GradingScale.objects.filter(
                min_score__lte=total_score,
                max_score__gte=total_score,
                is_active=True
            ).first()
            subject_grade = grading.grade if grading else 'F'

            position = result.subject_positions.get(score.subject.name, 'N/A')

            subject_data.append([
                score.subject.name,
                f"{ca_total:.2f}",
                f"{exam_total:.2f}",
                f"{total_score:.2f}",
                str(position),
                subject_grade
            ])

        subject_table = Table(subject_data, colWidths=[120, 80, 80, 80, 60, 60])
        subject_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a237e')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ALIGNMENT', (1, 1), (-1, -1), 'CENTER'),
        ]))
        story.append(subject_table)

        # Build PDF
        doc.build(story)
        buffer.seek(0)

        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="report_card_{student.admission_number}_{term}.pdf"'
        return response

class GradingScaleListCreateView(generics.ListCreateAPIView):
    queryset = GradingScale.objects.filter(is_active=True)
    serializer_class = GradingScaleSerializer