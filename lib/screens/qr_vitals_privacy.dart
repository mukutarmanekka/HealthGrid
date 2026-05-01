// lib/screens/qr_share/qr_share_screen.dart

import 'dart:async';
import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_typography.dart';
import '../models/models.dart';
import '../widgets/common/common_widgets.dart';
import '../services/qr_service.dart';
class QRShareScreen extends StatefulWidget {
  const QRShareScreen({super.key});

  @override
  State<QRShareScreen> createState() => _QRShareScreenState();
}

class _QRShareScreenState extends State<QRShareScreen> {
  String? _rawToken;
  String? _tokenId;
  DateTime? _expiresAt;
  bool _shareAll = true;
  Duration _remaining = Duration.zero;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _generateQR();
  }

  Future<void> _generateQR() async {
    try {
      final data = await QRService().generate(scope: _shareAll ? 'all' : 'last_6_months');
      setState(() {
        _rawToken   = data['raw_token'];
        _tokenId    = data['qr_token_id'];
        _expiresAt  = DateTime.now().add(const Duration(minutes: 5));
      });
      _timer?.cancel();
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted) return;
        setState(() => _remaining = _expiresAt!.difference(DateTime.now()));
        if (_remaining.isNegative) { 
          _timer?.cancel();
          _generateQR(); 
        }
      });
    } catch (e) {
      debugPrint('QR error: $e');
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _formattedTime {
    if (_remaining.isNegative) return "0:00";
    final m = _remaining.inMinutes.toString();
    final s = (_remaining.inSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: Column(
          children: [
            // Header
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Share Medical History', style: AppTypography.headlineSm),
                        Text('सहमति साझा करें', style: AppTypography.hindiSecondary),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // Timer badge
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: AppColors.secondaryFixed,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.timer_outlined, size: 16, color: AppColors.onSecondaryFixed),
                  const SizedBox(width: 6),
                  Text(
                    'Expires in $_formattedTime min',
                    style: AppTypography.labelLg.copyWith(color: AppColors.onSecondaryFixed),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // QR Code
            Expanded(
              child: Center(
                child: HGCard(
                  padding: const EdgeInsets.all(20),
                  child: _rawToken != null ? QrImageView(
                    data: _rawToken!,
                    version: QrVersions.auto,
                    size: 240,
                    eyeStyle: const QrEyeStyle(
                      eyeShape: QrEyeShape.square,
                      color: AppColors.primary,
                    ),
                    dataModuleStyle: const QrDataModuleStyle(
                      dataModuleShape: QrDataModuleShape.circle,
                      color: AppColors.onSurface,
                    ),
                  ) : const CircularProgressIndicator(),
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Share options
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: [
                  _ShareToggle(
                    title: 'Share All Records',
                    subtitle: 'Includes complete history & vitals',
                    value: _shareAll,
                    onChanged: (v) { setState(() => _shareAll = true); _generateQR(); },
                  ),
                  const SizedBox(height: 12),
                  _ShareToggle(
                    title: 'Share Only Last 6 Months',
                    subtitle: 'Recommended for routine checkups',
                    value: !_shareAll,
                    onChanged: (v) { setState(() => _shareAll = false); _generateQR(); },
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: AppColors.errorRed.withOpacity(0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.verified_user_rounded, size: 16, color: AppColors.errorRed),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Revoke Access Anytime', style: AppTypography.titleMd),
                            Text(
                              'Encryption ensures your data stays private during transit.',
                              style: AppTypography.bodySm,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  HGPrimaryButton(label: 'Done Sharing', onPressed: () async {
                    if (_tokenId != null) await QRService().revoke(_tokenId!);
                    if (mounted) Navigator.pop(context);
                  }),
                  const SizedBox(height: 16),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ShareToggle extends StatelessWidget {
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  const _ShareToggle({
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return HGCard(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTypography.titleMd),
                Text(subtitle, style: AppTypography.bodySm),
              ],
            ),
          ),
          Switch(value: value, onChanged: onChanged),
        ],
      ),
    );
  }
}

// ============================================================
// lib/screens/vitals/vitals_summary_screen.dart

class VitalsSummaryScreen extends StatelessWidget {
  final UserModel user;
  final VitalModel vitals;

  const VitalsSummaryScreen({
    super.key,
    required this.user,
    required this.vitals,
  });

  @override
  Widget build(BuildContext context) {
    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).top + kToolbarHeight + 16)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.only(left: 24, right: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('महत्वपूर्ण स्वास्थ्य संकेत', style: AppTypography.hindiSecondary),
                const SizedBox(height: 4),
                Text('Vitals\nSummary.', style: AppTypography.displayLg),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  children: user.chronicConditions.map((c) {
                    return Chip(
                      label: Text(c),
                      backgroundColor: c.contains('Diabetes') ? AppColors.secondaryFixed : AppColors.primaryFixed,
                      labelStyle: AppTypography.labelSm.copyWith(
                        color: c.contains('Diabetes') ? AppColors.secondary : AppColors.primary,
                      ),
                      side: BorderSide.none,
                    );
                  }).toList(),
                ),
                const SizedBox(height: 24),
              ],
            ),
          ),
        ),

        // BP + Sugar row
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              children: [
                Expanded(
                  child: HGCard(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(children: [
                          const Icon(Icons.favorite_rounded, size: 16, color: AppColors.errorRed),
                          const SizedBox(width: 6),
                          Text('BLOOD PRESSURE', style: AppTypography.overline),
                        ]),
                        const SizedBox(height: 12),
                        Text('${vitals.systolic}/${vitals.diastolic}', style: AppTypography.headlineLg),
                        Text('mmHg • ${vitals.bloodPressureStatus}', style: AppTypography.bodySm),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: HGCard(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(children: [
                          const Icon(Icons.water_drop_rounded, size: 16, color: AppColors.primary),
                          const Spacer(),
                          Text('SUGAR', style: AppTypography.overline),
                        ]),
                        const SizedBox(height: 12),
                        Text('${vitals.bloodSugar}', style: AppTypography.headlineLg),
                        Text('${vitals.bloodSugarUnit} • ${vitals.bloodSugarLabel}', style: AppTypography.bodySm),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        // Heart Rate
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: HGCard(
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('HEART RATE', style: AppTypography.overline),
                        const SizedBox(height: 8),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text('${vitals.heartRate}', style: AppTypography.displayMd),
                            Padding(
                              padding: const EdgeInsets.only(bottom: 6, left: 4),
                              child: Text('BPM', style: AppTypography.labelLg.copyWith(color: AppColors.onSurfaceVariant)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(color: AppColors.successGreen, shape: BoxShape.circle),
                          ),
                          const SizedBox(width: 6),
                          Text('STEADY RHYTHM', style: AppTypography.overline.copyWith(color: AppColors.successGreen)),
                        ]),
                      ],
                    ),
                  ),
                  // Sparkline placeholder
                  Container(
                    width: 120,
                    height: 60,
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: CustomPaint(painter: _HeartRatePainter()),
                  ),
                ],
              ),
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        // Weight row
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              children: [
                Expanded(
                  child: HGCard(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.scale_rounded, color: AppColors.onSurfaceVariant, size: 20),
                        const SizedBox(height: 8),
                        Text('WEIGHT', style: AppTypography.overline),
                        const SizedBox(height: 8),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text('${vitals.weight.toInt()}', style: AppTypography.headlineLg),
                            Padding(
                              padding: const EdgeInsets.only(bottom: 4, left: 4),
                              child: Text('kg', style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant)),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      gradient: AppColors.primaryGradient,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.trending_down_rounded, color: Colors.white, size: 22),
                        const SizedBox(height: 10),
                        Text(
                          'Trending 4% lower than last month. Good progress!',
                          style: AppTypography.bodyMd.copyWith(color: Colors.white, fontWeight: FontWeight.w500),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        // Wearable CTA
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: HGCard(
              padding: const EdgeInsets.all(20),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Automate Logs', style: AppTypography.headlineSm),
                        const SizedBox(height: 6),
                        Text(
                          'Connect your Apple Watch or Pixel Watch to sync vitals instantly.',
                          style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant),
                        ),
                        const SizedBox(height: 14),
                        HGPrimaryButton(label: 'Sync with Wearable', onPressed: () {}, width: 200),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Container(
                    width: 80,
                    height: 100,
                    decoration: BoxDecoration(
                      color: AppColors.onSurface,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: const Icon(Icons.watch_rounded, color: Colors.white60, size: 40),
                  ),
                ],
              ),
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 100)),
      ],
    );
  }
}

class _HeartRatePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.successGreen
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    final path = Path();
    final points = [0.1, 0.5, 0.4, 0.6, 0.2, 0.8, 0.3, 0.1, 0.5, 0.4, 0.6, 0.3];
    path.moveTo(0, size.height * 0.5);
    for (int i = 0; i < points.length; i++) {
      final x = size.width * i / points.length;
      final y = size.height * points[i];
      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(_) => false;
}

// ============================================================
// PrivacyConsentScreen

class PrivacyConsentScreen extends StatefulWidget {
  const PrivacyConsentScreen({super.key});

  @override
  State<PrivacyConsentScreen> createState() => _PrivacyConsentScreenState();
}

class _PrivacyConsentScreenState extends State<PrivacyConsentScreen> {
  bool _onDeviceFirst = true;
  bool _publicHealthData = false;

  @override
  Widget build(BuildContext context) {
    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).top + kToolbarHeight + 16)),

        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.only(left: 24, right: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Privacy\n& Consent', style: AppTypography.displayMd),
                Text('गोपनीयता और सहमति', style: AppTypography.hindiSecondary),
                const SizedBox(height: 20),
              ],
            ),
          ),
        ),

        // Data ownership banner
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                gradient: AppColors.primaryGradient,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.2),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.shield_rounded, color: Colors.white, size: 22),
                    ),
                    const SizedBox(width: 12),
                    Text('You own your data', style: AppTypography.titleLg.copyWith(color: Colors.white)),
                  ]),
                  const SizedBox(height: 12),
                  // Decorative shape
                  Align(
                    alignment: Alignment.centerRight,
                    child: Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.05),
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                  Text(
                    'Every health record, scan, and interaction is encrypted. You decide who sees what.',
                    style: AppTypography.bodyMd.copyWith(color: Colors.white70),
                  ),
                ],
              ),
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 24)),

        // Global preferences
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('GLOBAL PREFERENCES', style: AppTypography.overline),
                const SizedBox(height: 12),
                _PrefToggle(
                  title: 'On-device storage first',
                  subtitle: 'Prioritize local storage over cloud syncing.',
                  value: _onDeviceFirst,
                  onChanged: (v) => setState(() => _onDeviceFirst = v),
                ),
                const SizedBox(height: 12),
                _PrefToggle(
                  title: 'Public Health Data',
                  subtitle: 'Allow aggregated anonymous data for research.',
                  value: _publicHealthData,
                  onChanged: (v) => setState(() => _publicHealthData = v),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 24)),

        // Active consents
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('ACTIVE CONSENTS', style: AppTypography.overline),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(color: AppColors.secondaryFixed, borderRadius: BorderRadius.circular(20)),
                  child: Text('3 ACTIVE', style: AppTypography.labelSm.copyWith(color: AppColors.secondary)),
                ),
              ],
            ),
          ),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 12)),

        SliverList(
          delegate: SliverChildListDelegate([
            const _ConsentCard(
              icon: Icons.add_circle_rounded,
              iconColor: AppColors.errorRed,
              name: 'Apollo Hospitals',
              exp: 'Exp: Dec 2026',
              access: 'Access to Lab Reports & History',
            ),
            const _ConsentCard(
              icon: Icons.medication_rounded,
              iconColor: AppColors.secondary,
              name: 'Wellness Pharma',
              exp: 'Exp: Oct 2025',
              access: 'Access to Prescription Records',
            ),
          ]),
        ),

        // Audit log
        const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 12),
            child: Text('AUDIT LOG', style: TextStyle(
              fontFamily: 'PublicSans',
              fontSize: 11,
              fontWeight: FontWeight.w600,
              letterSpacing: 1.2,
              color: AppColors.onSurfaceVariant,
            )),
          ),
        ),

        SliverList(
          delegate: SliverChildListDelegate([
            const _AuditLogItem(title: 'Dr. Mehta accessed records', subtitle: '20 Mar 2026 via QR Scan', tag: 'VERIFIED', dotColor: AppColors.primary),
            const _AuditLogItem(title: 'Self: Exported PDF', subtitle: '15 Mar 2026 • 10:45 AM', dotColor: AppColors.onSurfaceVariant),
            const _AuditLogItem(title: 'Cloud Backup Sync', subtitle: '12 Mar 2026 • System Event', dotColor: AppColors.onSurfaceVariant),
          ]),
        ),

        const SliverToBoxAdapter(child: SizedBox(height: 100)),
      ],
    );
  }
}

class _PrefToggle extends StatelessWidget {
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;
  const _PrefToggle({required this.title, required this.subtitle, required this.value, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return HGCard(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
      child: Row(
        children: [
          Expanded(child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: AppTypography.titleMd),
              Text(subtitle, style: AppTypography.bodySm),
            ],
          )),
          Switch(value: value, onChanged: onChanged),
        ],
      ),
    );
  }
}

class _ConsentCard extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String name;
  final String exp;
  final String access;
  const _ConsentCard({required this.icon, required this.iconColor, required this.name, required this.exp, required this.access});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 12),
      child: HGCard(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Row(children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: iconColor.withOpacity(0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: iconColor, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Text(name, style: AppTypography.titleMd),
                    const Spacer(),
                    Text(exp, style: AppTypography.bodySm),
                  ]),
                  Text(access, style: AppTypography.bodySm),
                ],
              )),
            ]),
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(
                color: AppColors.errorContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                const Icon(Icons.cancel_rounded, size: 16, color: AppColors.errorRed),
                const SizedBox(width: 6),
                Text('Revoke', style: AppTypography.labelLg.copyWith(color: AppColors.errorRed)),
              ]),
            ),
          ],
        ),
      ),
    );
  }
}

class _AuditLogItem extends StatelessWidget {
  final String title;
  final String subtitle;
  final String? tag;
  final Color dotColor;
  const _AuditLogItem({required this.title, required this.subtitle, this.tag, required this.dotColor});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Container(width: 8, height: 8, decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTypography.titleMd),
                Text(subtitle, style: AppTypography.bodySm),
                if (tag != null) ...[
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppColors.primaryFixed,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(tag!, style: AppTypography.labelSm.copyWith(color: AppColors.primary)),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
