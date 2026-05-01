// lib/screens/onboarding/onboarding_screen.dart

import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../widgets/common/common_widgets.dart';
import '../../services/auth_service.dart';

class OnboardingData {
  final String superscript;
  final String superscriptHindi;
  final String title;
  final String titleAccent;
  final String body;
  final List<_Feature> features;
  final String imagePlaceholder;

  const OnboardingData({
    required this.superscript,
    required this.superscriptHindi,
    required this.title,
    this.titleAccent = '',
    required this.body,
    required this.features,
    required this.imagePlaceholder,
  });
}

class _Feature {
  final IconData icon;
  final String label;
  final String sublabel;
  const _Feature(this.icon, this.label, this.sublabel);
}

final List<OnboardingData> onboardingPages = [
  const OnboardingData(
    superscript: 'आपका डिजिटल स्वास्थ्य खजाना',
    superscriptHindi: '',
    title: 'Your Digital ',
    titleAccent: 'Health Vault',
    body: 'Securely store, organize, and access all your medical records in one high-security environment.',
    features: [
      _Feature(Icons.lock_rounded, 'End-to-End', 'Military-grade safety'),
      _Feature(Icons.bolt_rounded, 'Instant Access', 'Retrieve in seconds'),
    ],
    imagePlaceholder: 'vault',
  ),
  const OnboardingData(
    superscript: 'INTELLIGENT CARE',
    superscriptHindi: '',
    title: 'AI-Powered ',
    titleAccent: 'Insights.',
    body: 'Our sentinel AI reads your handwritten prescriptions, extracts vital trends, and alerts you to potential drug interactions automatically.',
    features: [
      _Feature(Icons.description_rounded, 'Prescription\nDigitalization', ''),
      _Feature(Icons.show_chart_rounded, 'Vital Signs\nForecasting', ''),
    ],
    imagePlaceholder: 'ai',
  ),
  const OnboardingData(
    superscript: 'CONNECTED CARE',
    superscriptHindi: '',
    title: 'Share Instantly,\n',
    titleAccent: 'Stay Private.',
    body: 'Generate time-limited QR codes. Share exactly what you choose, revoke access anytime.',
    features: [
      _Feature(Icons.qr_code_rounded, 'QR Sharing', 'Time-limited access'),
      _Feature(Icons.shield_rounded, 'BLE Proximity', 'Anonymous tracking'),
    ],
    imagePlaceholder: 'qr',
  ),
];

class OnboardingScreen extends StatefulWidget {
  final VoidCallback onComplete;
  const OnboardingScreen({super.key, required this.onComplete});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final PageController _controller = PageController();
  int _current = 0;

  void _next() {
    if (_current < onboardingPages.length - 1) {
      _controller.nextPage(
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOutCubic,
      );
    } else {
      widget.onComplete();
    }
  }

  void _prev() {
    _controller.previousPage(
      duration: const Duration(milliseconds: 400),
      curve: Curves.easeInOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: Column(
          children: [
            // Skip
            Align(
              alignment: Alignment.topRight,
              child: TextButton(
                onPressed: widget.onComplete,
                child: Text('Skip', style: AppTypography.titleMd.copyWith(color: AppColors.primary)),
              ),
            ),

            // Pages
            Expanded(
              child: PageView.builder(
                controller: _controller,
                onPageChanged: (i) => setState(() => _current = i),
                itemCount: onboardingPages.length,
                itemBuilder: (context, i) => _OnboardingPage(data: onboardingPages[i]),
              ),
            ),

            // Dots + buttons
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
              child: Column(
                children: [
                  // Dot indicators
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(onboardingPages.length, (i) {
                      final active = i == _current;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 300),
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        width: active ? 28 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: active ? AppColors.primary : AppColors.primaryFixed,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      );
                    }),
                  ),
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      if (_current > 0) ...[
                        SizedBox(
                          width: 56,
                          height: 56,
                          child: OutlinedButton(
                            onPressed: _prev,
                            style: OutlinedButton.styleFrom(
                              padding: EdgeInsets.zero,
                              shape: const CircleBorder(),
                              side: BorderSide(color: AppColors.outlineVariant.withOpacity(0.3)),
                            ),
                            child: const Icon(Icons.arrow_back_rounded, color: AppColors.onSurface),
                          ),
                        ),
                        const SizedBox(width: 16),
                      ],
                      Expanded(
                        child: HGPrimaryButton(
                          label: _current == onboardingPages.length - 1 ? 'Get Started' : 'Continue',
                          icon: const Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 20),
                          onPressed: _next,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _OnboardingPage extends StatelessWidget {
  final OnboardingData data;
  const _OnboardingPage({required this.data});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        children: [
          // Hero image placeholder
          Expanded(
            flex: 4,
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(28),
              ),
              child: Center(
                child: Icon(
                  data.imagePlaceholder == 'vault'
                      ? Icons.lock_rounded
                      : data.imagePlaceholder == 'ai'
                          ? Icons.psychology_rounded
                          : Icons.qr_code_rounded,
                  size: 80,
                  color: AppColors.primary.withOpacity(0.3),
                ),
              ),
            ),
          ),

          Expanded(
            flex: 5,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 8),
                // Superscript
                Text(data.superscript, style: AppTypography.overline.copyWith(color: AppColors.secondary)),
                const SizedBox(height: 8),
                // Title with accent
                RichText(
                  text: TextSpan(
                    style: AppTypography.headlineLg,
                    children: [
                      TextSpan(text: data.title),
                      TextSpan(
                        text: data.titleAccent,
                        style: AppTypography.headlineLg.copyWith(color: AppColors.primary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                Text(data.body, style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant)),
                const SizedBox(height: 24),
                // Features
                ...data.features.map((f) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainerLow,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Icon(f.icon, color: AppColors.primary, size: 20),
                      ),
                      const SizedBox(width: 14),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(f.label, style: AppTypography.titleMd),
                          if (f.sublabel.isNotEmpty)
                            Text(f.sublabel, style: AppTypography.bodySm),
                        ],
                      ),
                    ],
                  ),
                )),
              ],
            ),
          ),
        ],
      ),
    );
  }
}


// ============================================================
// LoginScreen

class LoginScreen extends StatefulWidget {
  final VoidCallback onLoginSuccess;
  const LoginScreen({super.key, required this.onLoginSuccess});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  int _tabIndex = 0;
  bool _isLogin = true;
  bool _isLoading = false;

  final _idController = TextEditingController();
  final _passwordController = TextEditingController();
  final _nameController = TextEditingController();
  final _dobController = TextEditingController();
  final _bloodGroupController = TextEditingController(text: 'O+');

  bool get _isAadhaar => _tabIndex == 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Column(
            children: [
              const SizedBox(height: 40),

              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: const BoxDecoration(
                      gradient: AppColors.primaryGradient,
                      borderRadius: BorderRadius.all(Radius.circular(14)),
                    ),
                    child: const Center(
                      child: Icon(Icons.health_and_safety_rounded, color: Colors.white, size: 28),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text('HealthGrid', style: AppTypography.headlineMd.copyWith(color: AppColors.primary)),
                ],
              ),

              const SizedBox(height: 40),

              Text('Welcome to HealthGrid', style: AppTypography.headlineLg, textAlign: TextAlign.center),
              const SizedBox(height: 8),
              Text(
                'Access your digital health records securely.',
                style: AppTypography.bodyMd.copyWith(color: AppColors.onSurfaceVariant),
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 40),

              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.onSurface.withOpacity(0.04),
                      blurRadius: 32,
                      spreadRadius: -4,
                      offset: const Offset(0, 12),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      decoration: BoxDecoration(
                        color: AppColors.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        children: [
                          _TabButton(label: 'Aadhaar', isActive: _tabIndex == 0, onTap: () => setState(() => _tabIndex = 0)),
                          _TabButton(label: 'Email', isActive: _tabIndex == 1, onTap: () => setState(() => _tabIndex = 1)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),

                    if (!_isLogin) ...[
                      const _Label('FULL NAME'),
                      _HGTextField(controller: _nameController, hint: 'e.g. Rahul Sharma'),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const _Label('DOB (YYYY-MM-DD)'),
                              _HGTextField(controller: _dobController, hint: '1990-01-01'),
                            ],
                          )),
                          const SizedBox(width: 12),
                          Expanded(child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const _Label('BLOOD GROUP'),
                              _HGTextField(controller: _bloodGroupController, hint: 'O+'),
                            ],
                          )),
                        ],
                      ),
                      const SizedBox(height: 16),
                    ],

                    _Label(_isAadhaar ? 'AADHAAR NUMBER' : 'EMAIL ADDRESS'),
                    _HGTextField(
                      controller: _idController,
                      hint: _isAadhaar ? '0000 0000 0000' : 'name@example.com',
                      keyboardType: _isAadhaar ? TextInputType.number : TextInputType.emailAddress,
                      icon: _isAadhaar ? Icons.badge_outlined : Icons.email_outlined,
                    ),

                    const SizedBox(height: 16),

                    const _Label('PASSWORD'),
                    _HGTextField(
                      controller: _passwordController,
                      hint: '••••••••',
                      obscureText: true,
                      icon: Icons.lock_outline_rounded,
                    ),

                    const SizedBox(height: 24),

                    HGPrimaryButton(
                      label: _isLogin ? 'Sign In' : 'Create Account',
                      isLoading: _isLoading,
                      onPressed: () async {
                        final id = _idController.text.trim();
                        final pw = _passwordController.text;
                        if (id.isEmpty || pw.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Please fill in all fields')),
                          );
                          return;
                        }
                        
                        setState(() => _isLoading = true);
                        try {
                          if (_isLogin) {
                            await AuthService().login(id, pw).timeout(
                              const Duration(seconds: 15),
                              onTimeout: () => throw Exception('Connection timed out. Is the backend running?'),
                            );
                          } else {
                            await AuthService().signup({
                              'identifier': id,
                              'type': _isAadhaar ? 'aadhaar' : 'email',
                              'password': pw,
                              'name': _nameController.text.trim(),
                              'dob': _dobController.text.trim(),
                              'blood_group': _bloodGroupController.text.trim(),
                            }).timeout(
                              const Duration(seconds: 15),
                              onTimeout: () => throw Exception('Connection timed out. Is the backend running?'),
                            );
                          }
                          if (mounted) widget.onLoginSuccess();
                        } catch (e) {
                          if (mounted) {
                            String msg = '${_isLogin ? "Login" : "Signup"} failed';
                            final errStr = e.toString().toLowerCase();
                            if (errStr.contains('timeout') || errStr.contains('timed out')) {
                              msg = 'Cannot reach server. Make sure backend is running.';
                            } else if (errStr.contains('connection refused')) {
                              msg = 'Server not running on port 8000.';
                            } else if (errStr.contains('401') || errStr.contains('invalid')) {
                              msg = 'Invalid credentials. Please try again.';
                            }
                            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                          }
                        } finally {
                          if (mounted) setState(() => _isLoading = false);
                        }
                      },
                    ),

                    const SizedBox(height: 20),

                    Row(
                      children: [
                        const Expanded(child: Divider()),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          child: Text(_isLogin ? 'NEW TO HEALTHGRID?' : 'ALREADY HAVE AN ACCOUNT?', style: AppTypography.labelSm),
                        ),
                        const Expanded(child: Divider()),
                      ],
                    ),

                    const SizedBox(height: 16),

                    GestureDetector(
                      onTap: () => setState(() => _isLogin = !_isLogin),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 24),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainerLow,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(_isLogin ? 'Create an Account' : 'Sign In instead', style: AppTypography.bodyMd.copyWith(color: AppColors.primary, fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 32),

              const Row(
                children: [
                  Expanded(child: _TrustBadge(icon: Icons.security_rounded, label: 'SECURITY', sublabel: 'End-to-end encrypted health vault.')),
                  SizedBox(width: 12),
                  Expanded(child: _TrustBadge(icon: Icons.account_balance_rounded, label: 'AUTHORITY', sublabel: 'NHM Digital Mission Partner.')),
                ],
              ),

              const SizedBox(height: 20),

              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.shield_rounded, size: 16, color: AppColors.successGreen),
                    const SizedBox(width: 8),
                    Text('SECURED BY NATIONAL HEALTH AUTHORITY', style: AppTypography.labelSm.copyWith(color: AppColors.onSurface)),
                  ],
                ),
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}

class _TabButton extends StatelessWidget {
  final String label;
  final bool isActive;
  final VoidCallback onTap;
  const _TabButton({required this.label, required this.isActive, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: isActive ? AppColors.surfaceContainerLowest : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
            boxShadow: isActive ? [BoxShadow(color: AppColors.onSurface.withOpacity(0.05), blurRadius: 8, offset: const Offset(0, 2))] : null,
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: AppTypography.labelLg.copyWith(
              color: isActive ? AppColors.primary : AppColors.onSurfaceVariant,
              fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
        ),
      ),
    );
  }
}

class _Label extends StatelessWidget {
  final String text;
  const _Label(this.text);
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Text(text, style: AppTypography.overline),
  );
}

class _HGTextField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final bool obscureText;
  final TextInputType? keyboardType;
  final IconData? icon;

  const _HGTextField({
    required this.controller,
    required this.hint,
    this.obscureText = false,
    this.keyboardType,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      obscureText: obscureText,
      keyboardType: keyboardType,
      style: AppTypography.bodyLg,
      decoration: InputDecoration(
        hintText: hint,
        suffixIcon: icon != null ? Icon(icon, color: AppColors.onSurfaceVariant) : null,
      ),
    );
  }
}

class _TrustBadge extends StatelessWidget {
  final IconData icon;
  final String label;
  final String sublabel;
  const _TrustBadge({required this.icon, required this.label, required this.sublabel});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: AppColors.onSurface.withOpacity(0.04), blurRadius: 16, offset: const Offset(0, 4))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.successGreen.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: AppColors.successGreen, size: 20),
          ),
          const SizedBox(height: 10),
          Text(label, style: AppTypography.overline),
          const SizedBox(height: 4),
          Text(sublabel, style: AppTypography.bodySm),
        ],
      ),
    );
  }
}
