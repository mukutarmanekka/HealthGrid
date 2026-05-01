import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../widgets/common/common_widgets.dart';
import '../../services/records_service.dart';
import 'add_record_screen.dart';

class VaultScreen extends StatefulWidget {
  const VaultScreen({super.key});

  @override
  State<VaultScreen> createState() => _VaultScreenState();
}

class _VaultScreenState extends State<VaultScreen> {
  bool _isLoading = true;
  List<dynamic> _records = [];

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final records = await RecordsService().getRecords();
      if (mounted) {
        setState(() {
          _records = records;
          _isLoading = false;
        });
      }
    } catch (e) {
      debugPrint('Vault Error: $e');
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _openAddRecord() async {
    final result = await Navigator.push(
      context, 
      MaterialPageRoute(builder: (_) => const AddRecordScreen())
    );
    if (result == true) {
      _loadData();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(
        backgroundColor: Colors.transparent,
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final hasCritical = _records.any((r) => r['is_critical'] == true);

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).top + kToolbarHeight + 16)),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(left: 24, right: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  RichText(
                    text: TextSpan(
                      style: AppTypography.headlineLg,
                      children: [
                        const TextSpan(text: 'Vault '),
                        TextSpan(
                          text: 'स्वास्थ्य वॉल्ट',
                          style: AppTypography.hindiHeadline.copyWith(color: AppColors.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Your encrypted digital life-stream of medical records and vitals.',
                    style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant),
                  ),
                  const SizedBox(height: 20),

                  // ── OCR & Add Record Action Bar ──
                  Row(
                    children: [
                      Expanded(
                        child: GestureDetector(
                          onTap: _openAddRecord,
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [AppColors.primary, Color(0xFF7C3AED)],
                              ),
                              borderRadius: BorderRadius.circular(16),
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.primary.withValues(alpha: 0.35),
                                  blurRadius: 12,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(Icons.document_scanner_rounded, color: Colors.white, size: 22),
                                const SizedBox(width: 8),
                                Text('Scan with AI OCR',
                                  style: AppTypography.titleMd.copyWith(color: Colors.white, fontWeight: FontWeight.w600)),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      GestureDetector(
                        onTap: _openAddRecord,
                        child: Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceContainerLow,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: AppColors.outlineVariant.withValues(alpha: 0.3)),
                          ),
                          child: const Icon(Icons.edit_note_rounded, color: AppColors.primary, size: 24),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),

          if (hasCritical)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: _AllergyAlertBanner(),
              ),
            ),

          if (hasCritical) const SliverToBoxAdapter(child: SizedBox(height: 24)),

          if (_records.isEmpty)
            SliverFillRemaining(child: VaultEmptyScreen(onAddTap: _openAddRecord))
          else
            SliverList(
              delegate: SliverChildBuilderDelegate(
                (context, i) {
                  final record = _records[i];
                  final isLast = i == _records.length - 1;
                  return _TimelineItem(record: record, isLast: isLast);
                },
                childCount: _records.length,
              ),
            ),

          const SliverToBoxAdapter(child: SizedBox(height: 100)),
        ],
      ),
    );
  }
}

class _AllergyAlertBanner extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.errorContainer,
        borderRadius: BorderRadius.circular(20),
        border: const Border(
          left: BorderSide(color: AppColors.errorRed, width: 4),
        ),
      ),
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.errorRed,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.warning_rounded, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('CRITICAL ALERT', style: AppTypography.overline.copyWith(color: AppColors.errorRed)),
                    const SizedBox(width: 8),
                    Text('महत्वपूर्ण सूचना', style: AppTypography.hindiSecondary.copyWith(color: AppColors.errorRed, fontSize: 10)),
                  ],
                ),
                Text('Penicillin Allergy', style: AppTypography.titleMd.copyWith(color: AppColors.errorRed)),
                Text(
                  'High severity reaction reported. Avoid all beta-lactam antibiotics.',
                  style: AppTypography.bodySm.copyWith(color: AppColors.errorRed.withOpacity(0.8)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TimelineItem extends StatelessWidget {
  final Map<String, dynamic> record;
  final bool isLast;
  const _TimelineItem({required this.record, required this.isLast});

  @override
  Widget build(BuildContext context) {
    String typeLabel = (record['record_type'] ?? '').toString().toUpperCase();
    String title = record['title'] ?? 'Record';
    String docName = record['doctor_name'] ?? '';
    String recDate = record['record_date'] ?? '';
    String recStatus = record['status'] ?? '';

    DateTime parsedDate = DateTime.tryParse(recDate) ?? DateTime.now();
    final isPast = parsedDate.isBefore(DateTime.now());
    final dotColor = isPast ? AppColors.primary : AppColors.secondary;

    IconData icon = Icons.description_outlined;
    Color color = AppColors.primary;
    if (typeLabel.contains('PRESCRIPTION')) {
      icon = Icons.medication_rounded;
    } else if (typeLabel.contains('LAB')) { icon = Icons.science_rounded; color = AppColors.secondary; }
    else if (typeLabel.contains('CONSULTATION')) icon = Icons.medical_services_rounded;

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 56,
            child: Column(
              children: [
                const SizedBox(height: 20),
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: dotColor,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: dotColor.withOpacity(0.3),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Icon(icon, color: Colors.white, size: 18),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      color: AppColors.primaryFixed,
                    ),
                  ),
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(right: 24, bottom: 16),
              child: HGCard(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(typeLabel, style: AppTypography.overline.copyWith(color: color)),
                        const Spacer(),
                        if (recStatus.isNotEmpty)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: recStatus.toLowerCase() == 'ongoing'
                                  ? AppColors.primaryFixed
                                  : AppColors.secondaryFixed,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              recStatus,
                              style: AppTypography.labelSm.copyWith(
                                color: recStatus.toLowerCase() == 'ongoing' ? AppColors.primary : AppColors.onSecondaryFixed,
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(title, style: AppTypography.headlineSm),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        const Icon(Icons.person_outline_rounded, size: 14, color: AppColors.onSurfaceVariant),
                        const SizedBox(width: 4),
                        Text(record['facility_name'] ?? docName, style: AppTypography.bodySm),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        const Icon(Icons.calendar_today_outlined, size: 14, color: AppColors.onSurfaceVariant),
                        const SizedBox(width: 4),
                        Text(DateFormat('dd MMM yyyy').format(parsedDate), style: AppTypography.bodySm),
                      ],
                    ),
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        onPressed: () {
                          Navigator.push(context, MaterialPageRoute(
                            builder: (_) => RecordDetailScreen(recordId: record['id'])
                          ));
                        },
                        style: OutlinedButton.styleFrom(
                          side: BorderSide(color: AppColors.outlineVariant.withOpacity(0.3)),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                        ),
                        child: Text('View Details', style: AppTypography.labelLg),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class RecordDetailScreen extends StatefulWidget {
  final String recordId;
  const RecordDetailScreen({super.key, required this.recordId});

  @override
  State<RecordDetailScreen> createState() => _RecordDetailScreenState();
}

class _RecordDetailScreenState extends State<RecordDetailScreen> {
  bool _isLoading = true;
  Map<String, dynamic>? _record;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await RecordsService().getRecord(widget.recordId);
      if (mounted) setState(() { _record = r; _isLoading = false; });
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Record Details')),
      body: _isLoading 
        ? const Center(child: CircularProgressIndicator())
        : Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_record?['record_type']?.toString().toUpperCase() ?? '', style: AppTypography.overline.copyWith(color: AppColors.primary)),
                const SizedBox(height: 8),
                Text(_record?['title'] ?? '', style: AppTypography.displayMd),
                const SizedBox(height: 24),
                Text('Doctor: ${_record?['doctor_name'] ?? ''}', style: AppTypography.titleMd),
                const SizedBox(height: 8),
                Text('Facility: ${_record?['facility_name'] ?? ''}', style: AppTypography.titleMd),
                const SizedBox(height: 8),
                Text('Date: ${_record?['record_date'] ?? ''}', style: AppTypography.titleMd),
                const SizedBox(height: 8),
                Text('Status: ${_record?['status'] ?? ''}', style: AppTypography.titleMd),
              ],
            ),
          ),
    );
  }
}

class VaultEmptyScreen extends StatelessWidget {
  final VoidCallback onAddTap;
  const VaultEmptyScreen({super.key, required this.onAddTap});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          flex: 5,
          child: Container(
            margin: const EdgeInsets.symmetric(horizontal: 24),
            decoration: const BoxDecoration(
              color: Color(0xFF1A1A2E),
              borderRadius: BorderRadius.all(Radius.circular(24)),
            ),
            child: Center(
              child: Icon(Icons.lock_rounded, size: 80, color: AppColors.primary.withOpacity(0.5)),
            ),
          ),
        ),
        Expanded(
          flex: 4,
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                const SizedBox(height: 24),
                Text(
                  'No records yet – Start building your Health Vault',
                  style: AppTypography.headlineLg,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text('कोई रिकॉर्ड नहीं', style: AppTypography.hindiBody, textAlign: TextAlign.center),
                const SizedBox(height: 28),
                HGPrimaryButton(
                  label: 'Add Your First Record',
                  icon: const Icon(Icons.add_circle_outline_rounded, color: Colors.white),
                  onPressed: onAddTap,
                ),
                const SizedBox(height: 16),
                Text(
                  'Securely store prescriptions, scans, and reports.',
                  style: AppTypography.bodySm,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
