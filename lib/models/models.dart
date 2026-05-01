// lib/models/user_model.dart

import 'package:flutter/material.dart';

class UserModel {
  final String id;
  final String name;
  final String abhaNumber;
  final String gender;
  final int age;
  final List<String> chronicConditions;
  final List<String> allergies;
  final String? avatarUrl;
  final int healthScore;
  final int daysSinceCheckup;

  const UserModel({
    required this.id,
    required this.name,
    required this.abhaNumber,
    required this.gender,
    required this.age,
    this.chronicConditions = const [],
    this.allergies = const [],
    this.avatarUrl,
    this.healthScore = 0,
    this.daysSinceCheckup = 0,
  });

  // Demo user
  static const UserModel demo = UserModel(
    id: 'u001',
    name: 'Vinay Kumar',
    abhaNumber: '12-3456-7890-1234',
    gender: 'Male',
    age: 42,
    chronicConditions: ['Diabetes Type 2', 'Hypertension'],
    allergies: ['Penicillin'],
    healthScore: 10450,
    daysSinceCheckup: 7,
  );
}

// ============================================================
// HealthRecord model

enum RecordType {
  prescription,
  labReport,
  immunization,
  gpVisit,
  diagnostic,
}

class HealthRecord {
  final String id;
  final RecordType type;
  final String title;
  final String subtitle;
  final String facility;
  final DateTime date;
  final String? status;
  final Map<String, String>? metrics;

  const HealthRecord({
    required this.id,
    required this.type,
    required this.title,
    required this.subtitle,
    required this.facility,
    required this.date,
    this.status,
    this.metrics,
  });

  String get typeLabel {
    switch (type) {
      case RecordType.prescription: return 'PRESCRIPTION';
      case RecordType.labReport: return 'LAB RESULT';
      case RecordType.immunization: return 'IMMUNIZATION';
      case RecordType.gpVisit: return 'GENERAL PRACTITIONER';
      case RecordType.diagnostic: return 'DIAGNOSTIC LABS';
    }
  }

  Color get typeColor {
    switch (type) {
      case RecordType.prescription: return const Color(0xFF5300B7);
      case RecordType.labReport: return const Color(0xFFE91E8C);
      case RecordType.immunization: return const Color(0xFF10B981);
      case RecordType.gpVisit: return const Color(0xFF6D28D9);
      case RecordType.diagnostic: return const Color(0xFF0EA5E9);
    }
  }

  // Demo records
  static final List<HealthRecord> demoRecords = [
    HealthRecord(
      id: 'r001',
      type: RecordType.prescription,
      title: 'Metformin (500mg)',
      subtitle: 'Dr. Ananya Sharma',
      facility: 'Dr. Ananya Sharma',
      date: DateTime(2026, 3, 18),
      status: 'Ongoing',
    ),
    HealthRecord(
      id: 'r002',
      type: RecordType.gpVisit,
      title: 'Routine Check-up',
      subtitle: 'Dr. Vikram Malhotra',
      facility: 'Dr. Vikram Malhotra',
      date: DateTime(2026, 3, 15),
      status: 'Completed',
    ),
    HealthRecord(
      id: 'r003',
      type: RecordType.diagnostic,
      title: 'CBC + Blood Sugar',
      subtitle: 'Apollo Diagnostics',
      facility: 'Apollo Diagnostics',
      date: DateTime(2026, 3, 10),
      metrics: {'GLUCOSE': '98 mg/dL', 'STATUS': 'Normal'},
    ),
    HealthRecord(
      id: 'r004',
      type: RecordType.immunization,
      title: 'COVID-19 Booster',
      subtitle: 'Public Health Center',
      facility: 'Public Health Center',
      date: DateTime(2026, 1, 2),
    ),
    HealthRecord(
      id: 'r005',
      type: RecordType.immunization,
      title: 'COVID-19 Booster',
      subtitle: 'Fortis Hospital',
      facility: 'Fortis Hospital',
      date: DateTime(2023, 10, 12),
    ),
    HealthRecord(
      id: 'r006',
      type: RecordType.labReport,
      title: 'Complete Blood Count',
      subtitle: 'Max Healthcare',
      facility: 'Max Healthcare',
      date: DateTime(2023, 10, 5),
    ),
  ];
}

// ============================================================
// lib/models/vital_model.dart

class VitalModel {
  final int systolic;
  final int diastolic;
  final int heartRate;
  final double weight;
  final int bloodSugar;
  final String bloodSugarUnit;
  final String bloodSugarLabel;
  final String bloodPressureStatus;

  const VitalModel({
    required this.systolic,
    required this.diastolic,
    required this.heartRate,
    required this.weight,
    required this.bloodSugar,
    this.bloodSugarUnit = 'mg/dL',
    this.bloodSugarLabel = 'Fasting',
    this.bloodPressureStatus = 'Normal',
  });

  static const VitalModel demo = VitalModel(
    systolic: 122,
    diastolic: 78,
    heartRate: 72,
    weight: 68,
    bloodSugar: 98,
  );
}

// ============================================================
// lib/models/alert_model.dart

enum AlertSeverity { low, medium, high, critical }

class AlertModel {
  final String id;
  final AlertSeverity severity;
  final String title;
  final String titleHindi;
  final String body;
  final String? actionLabel;
  final DateTime timestamp;

  const AlertModel({
    required this.id,
    required this.severity,
    required this.title,
    required this.titleHindi,
    required this.body,
    this.actionLabel,
    required this.timestamp,
  });

  static final List<AlertModel> demoAlerts = [
    AlertModel(
      id: 'a001',
      severity: AlertSeverity.critical,
      title: 'Proximity Alert',
      titleHindi: 'नजदीकी खतरा चेतावनी',
      body: 'High-risk alert – A confirmed dengue case is within 50m of you.',
      actionLabel: 'Book Nearest Govt Test Centre',
      timestamp: DateTime.now().subtract(const Duration(minutes: 5)),
    ),
  ];
}
