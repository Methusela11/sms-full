from rest_framework import serializers
from .models import ClassStream, Subject, Student, StudentScore, StudentResult, GradingScale
from django.db.models import Sum, Avg

class ClassStreamSerializer(serializers.ModelSerializer):
    total_students = serializers.IntegerField(read_only=True)
    average_performance = serializers.FloatField(read_only=True)

    class Meta:
        model = ClassStream
        fields = '__all__'

class SubjectSerializer(serializers.ModelSerializer):
    class_streams_details = ClassStreamSerializer(source='class_streams', many=True, read_only=True)

    class Meta:
        model = Subject
        fields = '__all__'

class StudentSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    class_stream_name = serializers.CharField(source='class_stream.name', read_only=True)

    class Meta:
        model = Student
        fields = '__all__'

class StudentScoreSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = StudentScore
        fields = '__all__'

class StudentResultSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission = serializers.CharField(source='student.admission_number', read_only=True)
    class_stream = serializers.CharField(source='student.class_stream.name', read_only=True)

    class Meta:
        model = StudentResult
        fields = '__all__'

class GradingScaleSerializer(serializers.ModelSerializer):
    class Meta:
        model = GradingScale
        fields = '__all__'

class StudentPerformanceSerializer(serializers.Serializer):
    student_id = serializers.IntegerField()
    student_name = serializers.CharField()
    admission_number = serializers.CharField()
    subject_scores = serializers.DictField()
    total_marks = serializers.FloatField()
    average_score = serializers.FloatField()
    grade = serializers.CharField()
    class_position = serializers.IntegerField()