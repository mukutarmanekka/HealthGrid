import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../models/models.dart';
import '../../widgets/common/common_widgets.dart';
import '../../services/records_service.dart';
import '../../services/api_service.dart';

class HomeScreen extends StatefulWidget {
  final UserModel user; // keeping for backward compatibility in constructor
  final VoidCallback onViewTimeline;
  final VoidCallback onViewAllRecords;

  const HomeScreen({
    super.key,
    required this.user,
    required this.onViewTimeline,
    required this.onViewAllRecords,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  bool _isLoading = true;
  Map<String, dynamic>? _profile;
  List<dynamic> _records = [];
  int _daysSinceCheckup = 0;
  int _activeCount = 0;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final records = await RecordsService().getRecords();
      final profileResponse = await ApiService().dio.get('/citizens/me');
      
      int days = 0;
      if (records.isNotEmpty) {
        final lastDate = DateTime.parse(records.first['record_date']);
        days = DateTime.now().difference(lastDate).inDays;
      }
      
      final activeCount = records.where((r) => r['status'] == 'ongoing').length;

      if (mounted) {
        setState(() {
          _profile = profileResponse.data;
          _records = records;
          _daysSinceCheckup = days;
          _activeCount = activeCount;
          _isLoading = false;
        });
      }
    } catch (e) {
      debugPrint('HomeScreen Error: $e');
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final recentRecords = _records.take(3).toList();
    final String firstName = _profile?['name']?.split(' ').first ?? 'User';
    final String identityLabel = _profile?['aadhaar_number'] != null ? 'Aadhaar Number' : 'Email Address';
    final String identityValue = _profile?['aadhaar_number'] ?? _profile?['email'] ?? '';
    final String fullName = _profile?['name'] ?? '';

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).top + kToolbarHeight + 16)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.only(left: 24, right: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Welcome, $firstName 👋', style: AppTypography.displayMd),
                const SizedBox(height: 4),
                Text('नमस्ते, $firstName', style: AppTypography.hindiSecondary),
                const SizedBox(height: 28),
              ],
            ),
          ),
        ),



        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              children: [
                const Expanded(
                  child: _StatCard(
                    icon: Icons.favorite_rounded,
                    iconColor: AppColors.secondary,
                    value: '850', // Mocked health score
                    label: 'HEALTH SCORE / स्कोर',
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _StatCard(
                    icon: Icons.calendar_today_rounded,
                    iconColor: AppColors.errorRed,
                    value: '$_daysSinceCheckup',
                    valueUnit: ' days',
                    label: 'SINCE CHECK-UP / जांच',
                  ),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: HGCard(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              onTap: () {},
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.show_chart_rounded, color: AppColors.primary),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('$_activeCount Active Conditions', style: AppTypography.titleMd),
                        Text('$_activeCount सक्रिय स्थितियां', style: AppTypography.hindiBody),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right_rounded, color: AppColors.onSurfaceVariant),
                ],
              ),
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: GestureDetector(
              onTap: widget.onViewTimeline,
              child: Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: AppColors.primaryGradient,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('View Complete Medical Timeline', style: AppTypography.titleLg.copyWith(color: Colors.white)),
                          const SizedBox(height: 4),
                          Text('पूर्ण चिकित्सा समयरेखा देखें', style: AppTypography.hindiBody.copyWith(color: Colors.white60)),
                        ],
                      ),
                    ),
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.2),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 20),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 28)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Recent Records', style: AppTypography.headlineSm),
                TextButton(
                  onPressed: widget.onViewAllRecords,
                  child: Text('See All', style: AppTypography.labelLg.copyWith(color: AppColors.primary)),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        SliverList(
          delegate: SliverChildBuilderDelegate(
            (context, i) => Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 12),
              child: _RecentRecordRow(record: recentRecords[i]),
            ),
            childCount: recentRecords.length,
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 100)),
      ],
    );
  }
}

class _IdentityCard extends StatelessWidget {
  final String label;
  final String value;
  final String name;
  const _IdentityCard({required this.label, required this.value, required this.name});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: AppColors.abhaCardGradient,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('IDENTITY / पहचान', style: AppTypography.overline.copyWith(color: Colors.white60)),
                    const SizedBox(height: 4),
                    Text(label, style: AppTypography.titleLg.copyWith(color: Colors.white)),
                  ],
                ),
              ),
              const Icon(Icons.qr_code_2_rounded, color: Colors.white70, size: 32),
            ],
          ),
          const SizedBox(height: 20),
          CustomPaint(
            size: const Size(double.infinity, 20),
            painter: _WavePainter(),
          ),
          const SizedBox(height: 16),
          Text(
            value,
            style: AppTypography.headlineMd.copyWith(
              color: Colors.white,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.5,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(name.toUpperCase(), style: AppTypography.labelLg.copyWith(color: Colors.white70)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.verified_rounded, color: Colors.white, size: 14),
                    const SizedBox(width: 6),
                    Text('LINKED', style: AppTypography.labelSm.copyWith(color: Colors.white)),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _WavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white.withOpacity(0.15)
      ..strokeWidth = 1.5
      ..style = PaintingStyle.stroke;
    final path = Path();
    path.moveTo(0, 10);
    for (double x = 0; x < size.width; x += 20) {
      path.quadraticBezierTo(x + 5, 0, x + 10, 10);
      path.quadraticBezierTo(x + 15, 20, x + 20, 10);
    }
    canvas.drawPath(path, paint);
  }
  @override
  bool shouldRepaint(_) => false;
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String value;
  final String? valueUnit;
  final String label;

  const _StatCard({
    required this.icon,
    required this.iconColor,
    required this.value,
    this.valueUnit,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return HGCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: iconColor.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 20),
          ),
          const SizedBox(height: 12),
          RichText(
            text: TextSpan(
              style: AppTypography.displayMd.copyWith(fontSize: 32),
              children: [
                TextSpan(text: value),
                if (valueUnit != null)
                  TextSpan(
                    text: valueUnit,
                    style: AppTypography.labelLg.copyWith(color: AppColors.errorRed),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 4),
          Text(label, style: AppTypography.overline),
        ],
      ),
    );
  }
}

class _RecentRecordRow extends StatelessWidget {
  final Map<String, dynamic> record;
  const _RecentRecordRow({required this.record});

  @override
  Widget build(BuildContext context) {
    String typeLabel = (record['record_type'] ?? '').toString().toUpperCase();
    String title = record['title'] ?? 'Record';
    String docName = record['doctor_name'] ?? '';
    String recDate = record['record_date'] ?? '';

    IconData icon = Icons.description_outlined;
    Color color = AppColors.primary;
    if (typeLabel.contains('PRESCRIPTION')) {
      icon = Icons.medication_rounded;
    } else if (typeLabel.contains('LAB')) {
      icon = Icons.science_rounded;
      color = AppColors.secondary;
    } else if (typeLabel.contains('CONSULTATION')) {
      icon = Icons.medical_services_rounded;
    }

    return HGCard(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(typeLabel, style: AppTypography.overline.copyWith(color: color)),
                Text(title, style: AppTypography.titleMd),
                Text(
                  '$docName • $recDate',
                  style: AppTypography.bodySm,
                ),
              ],
            ),
          ),
          const Icon(Icons.description_outlined, color: AppColors.onSurfaceVariant, size: 20),
        ],
      ),
    );
  }
}
