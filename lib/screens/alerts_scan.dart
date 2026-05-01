// lib/widgets/alerts/proximity_alert_modal.dart

import 'package:flutter/material.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_typography.dart';
import '../widgets/common/common_widgets.dart';

class ProximityAlertModal extends StatelessWidget {
  final VoidCallback onBook;
  final VoidCallback onDismiss;

  const ProximityAlertModal({
    super.key,
    required this.onBook,
    required this.onDismiss,
  });

  static Future<void> show(BuildContext context) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ProximityAlertModal(onBook: () {}, onDismiss: () => Navigator.pop(context)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(28),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Red header
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: const BoxDecoration(
              color: AppColors.errorRed,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.warning_rounded, color: Colors.white, size: 26),
                ),
                const SizedBox(width: 14),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('नजदीकी खतरा चेतावनी', style: AppTypography.hindiBody.copyWith(color: Colors.white70, fontSize: 12)),
                    Text('Proximity Alert', style: AppTypography.headlineSm.copyWith(color: Colors.white)),
                  ],
                ),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  Container(width: 8, height: 8, decoration: const BoxDecoration(color: AppColors.errorRed, shape: BoxShape.circle)),
                  const SizedBox(width: 8),
                  Text('IMMEDIATE ACTION REQUIRED', style: AppTypography.overline.copyWith(color: AppColors.errorRed)),
                ]),

                const SizedBox(height: 12),

                Text(
                  '⚠️ High-risk alert – A confirmed dengue case is within 50m of you.',
                  style: AppTypography.headlineSm,
                ),

                const SizedBox(height: 16),

                // Personalized warning
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(14),
                    border: const Border(left: BorderSide(color: AppColors.primary, width: 3)),
                  ),
                  child: RichText(
                    text: TextSpan(
                      style: AppTypography.bodyMd,
                      children: [
                        const TextSpan(text: 'You are '),
                        TextSpan(
                          text: 'diabetic',
                          style: AppTypography.bodyMd.copyWith(
                            color: AppColors.primary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const TextSpan(
                          text: ' – medical records indicate increased vulnerability. Seek PCR test immediately.',
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 20),

                HGPrimaryButton(
                  label: 'Book Nearest Govt Test Centre',
                  icon: const Icon(Icons.chevron_right_rounded, color: Colors.white),
                  onPressed: onBook,
                ),

                const SizedBox(height: 12),

                HGSecondaryButton(label: 'Dismiss', onPressed: onDismiss),

                const SizedBox(height: 8),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================
// lib/screens/scan/scan_prescription_screen.dart

class ScanPrescriptionScreen extends StatelessWidget {
  const ScanPrescriptionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // Camera view placeholder
          Positioned.fill(
            child: Container(
              color: const Color(0xFF2A2A2A),
              child: Center(
                child: Text(
                  'Camera Preview',
                  style: AppTypography.bodyMd.copyWith(color: Colors.white30),
                ),
              ),
            ),
          ),

          // Top bar
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                children: [
                  GestureDetector(
                    onTap: () => Navigator.of(context).pop(),
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: Colors.black45,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Upload Prescription', style: AppTypography.titleMd.copyWith(color: Colors.white)),
                      Text('पर्चा अपलोड करें', style: AppTypography.hindiSecondary.copyWith(color: Colors.white60)),
                    ],
                  ),
                  const Spacer(),
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: Colors.black45,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.bolt_rounded, color: Colors.white),
                  ),
                ],
              ),
            ),
          ),

          // Scan frame corners
          Center(
            child: SizedBox(
              width: 280,
              height: 360,
              child: Stack(
                children: [
                  // Top left
                  const Positioned(top: 0, left: 0, child: _Corner(rotation: 0)),
                  // Top right
                  const Positioned(top: 0, right: 0, child: _Corner(rotation: 90)),
                  // Bottom right
                  const Positioned(bottom: 0, right: 0, child: _Corner(rotation: 180)),
                  // Bottom left
                  const Positioned(bottom: 0, left: 0, child: _Corner(rotation: 270)),
                  // Label
                  Align(
                    alignment: Alignment.bottomCenter,
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 20),
                      child: Text('Place prescription inside frame',
                        style: AppTypography.labelLg.copyWith(color: AppColors.secondary)),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Bottom sheet
          Align(
            alignment: Alignment.bottomCenter,
            child: Container(
              decoration: const BoxDecoration(
                color: AppColors.surfaceContainerLowest,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              ),
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Drag handle
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: AppColors.outlineVariant,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Smart Capture', style: AppTypography.headlineSm),
                            Text('Convert handwriting to digital records instantly', style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant)),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: AppColors.primaryFixed,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text('AI\nENABLED', style: AppTypography.labelSm.copyWith(color: AppColors.primary, height: 1.3)),
                      ),
                    ],
                  ),

                  const SizedBox(height: 20),

                  Row(
                    children: [
                      Expanded(
                        child: GestureDetector(
                          onTap: () {},
                          child: Container(
                            height: 100,
                            decoration: BoxDecoration(
                              color: AppColors.surfaceContainerLow,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Container(
                                  width: 48,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: AppColors.surfaceContainerLowest,
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                  child: const Icon(Icons.upload_file_rounded, color: AppColors.primary, size: 24),
                                ),
                                const SizedBox(height: 8),
                                Text('Gallery', style: AppTypography.titleMd),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: GestureDetector(
                          onTap: () {},
                          child: Container(
                            height: 100,
                            decoration: BoxDecoration(
                              gradient: AppColors.primaryGradient,
                              borderRadius: BorderRadius.circular(20),
                              boxShadow: [BoxShadow(color: AppColors.primary.withOpacity(0.3), blurRadius: 16, offset: const Offset(0, 6))],
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Container(
                                  width: 48,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: Colors.white.withOpacity(0.2),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.auto_awesome_rounded, color: Colors.white, size: 24),
                                ),
                                const SizedBox(height: 8),
                                Text('Use AI OCR', style: AppTypography.titleMd.copyWith(color: Colors.white)),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  Center(
                    child: RichText(
                      text: TextSpan(
                        style: AppTypography.bodySm,
                        children: [
                          const TextSpan(text: 'Powered by '),
                          TextSpan(text: 'Tesseract + Gemini 1.5 Pro', style: AppTypography.labelLg.copyWith(color: AppColors.primary)),
                          const TextSpan(text: ' for 99.2% accuracy in clinical handwriting.'),
                        ],
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Corner extends StatelessWidget {
  final double rotation;
  const _Corner({required this.rotation});

  @override
  Widget build(BuildContext context) {
    return Transform.rotate(
      angle: rotation * 3.14159 / 180,
      child: CustomPaint(size: const Size(28, 28), painter: _CornerPainter()),
    );
  }
}

class _CornerPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.secondary
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    canvas.drawLine(const Offset(0, 0), Offset(size.width, 0), paint);
    canvas.drawLine(const Offset(0, 0), Offset(0, size.height), paint);
  }

  @override
  bool shouldRepaint(_) => false;
}
