from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError
from django.db.models import Avg, Sum, Count
from decimal import Decimal

class ClassStream(models.Model):
    name = models.CharField(max_length=50, unique=True)
    code = models.CharField(max_length=10, unique=True)
    capacity = models.IntegerField(default=40)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    def get_total_students(self):
        return self.students.count()

    def get_average_performance(self):
        results = StudentResult.objects.filter(student__class_stream=self)
        return results.aggregate(Avg('total_marks'))['total_marks__avg'] or 0

class Subject(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True)
    class_streams = models.ManyToManyField(ClassStream, related_name='subjects')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"

class Student(models.Model):
    GENDER_CHOICES = [
        ('M', 'Male'),
        ('F', 'Female'),
        ('O', 'Other'),
    ]

    admission_number = models.CharField(max_length=20, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15)
    address = models.TextField()
    class_stream = models.ForeignKey(ClassStream, on_delete=models.CASCADE, related_name='students')
    enrollment_date = models.DateField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['last_name', 'first_name']

    def __str__(self):
        return f"{self.admission_number} - {self.first_name} {self.last_name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

class StudentScore(models.Model):
    ASSESSMENT_TYPES = [
        ('CA1', 'Continuous Assessment 1'),
        ('CA2', 'Continuous Assessment 2'),
        ('CA3', 'Continuous Assessment 3'),
        ('EXAM', 'Examination'),
    ]

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='scores')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    assessment_type = models.CharField(max_length=4, choices=ASSESSMENT_TYPES)
    score = models.DecimalField(max_digits=5, decimal_places=2, validators=[MinValueValidator(0), MaxValueValidator(100)])
    term = models.CharField(max_length=20, default='Term 1')
    academic_year = models.CharField(max_length=9)  # e.g., "2024-2025"
    recorded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ['student', 'subject', 'assessment_type', 'term', 'academic_year']
        ordering = ['-academic_year', '-term', 'subject__name']

    def __str__(self):
        return f"{self.student.full_name} - {self.subject.name} - {self.assessment_type}: {self.score}"

    def clean(self):
        if self.score < 0 or self.score > 100:
            raise ValidationError('Score must be between 0 and 100')

class StudentResult(models.Model):
    GRADE_CHOICES = [
        ('A', 'A (80-100) - Excellent'),
        ('B', 'B (70-79) - Very Good'),
        ('C', 'C (60-69) - Good'),
        ('D', 'D (50-59) - Satisfactory'),
        ('E', 'E (40-49) - Pass'),
        ('F', 'F (0-39) - Fail'),
    ]

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='results')
    term = models.CharField(max_length=20)
    academic_year = models.CharField(max_length=9)
    total_marks = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    average_score = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    grade = models.CharField(max_length=1, choices=GRADE_CHOICES)
    class_position = models.IntegerField(null=True, blank=True)
    subject_positions = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ['student', 'term', 'academic_year']
        ordering = ['-academic_year', '-term', '-average_score']

    def __str__(self):
        return f"{self.student.full_name} - {self.term} {self.academic_year}: {self.grade}"

    def calculate_grade(self):
        if self.average_score >= 80:
            return 'A'
        elif self.average_score >= 70:
            return 'B'
        elif self.average_score >= 60:
            return 'C'
        elif self.average_score >= 50:
            return 'D'
        elif self.average_score >= 40:
            return 'E'
        else:
            return 'F'

    def save(self, *args, **kwargs):
        self.grade = self.calculate_grade()
        super().save(*args, **kwargs)

class GradingScale(models.Model):
    grade = models.CharField(max_length=1, unique=True)
    min_score = models.DecimalField(max_digits=5, decimal_places=2)
    max_score = models.DecimalField(max_digits=5, decimal_places=2)
    description = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['min_score']

    def __str__(self):
        return f"{self.grade}: {self.min_score} - {self.max_score}"