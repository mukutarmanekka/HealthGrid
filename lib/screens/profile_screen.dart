import 'package:flutter/material.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_typography.dart';
import '../widgets/common/common_widgets.dart';
import 'qr_vitals_privacy.dart' show PrivacyConsentScreen;
import 'onboarding/onboarding_login.dart' show LoginScreen;
import '../services/api_service.dart';
import '../services/auth_service.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _isLoading = true;
  Map<String, dynamic>? _profile;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    try {
      final res = await ApiService().dio.get('/citizens/me');
      if (mounted) setState(() { _profile = res.data; _isLoading = false; });
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());

    final name = _profile?['name'] ?? 'User';
    final identity = _profile?['aadhaar_number'] ?? _profile?['email'] ?? '';
    final pcode = _profile?['patient_code'];
    final displayId = pcode != null ? 'ID: $pcode' : identity;

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).top + kToolbarHeight + 16)),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 36,
                  backgroundColor: AppColors.primaryFixed,
                  child: Text(name.isNotEmpty ? name[0] : 'U', style: AppTypography.displayLg.copyWith(color: AppColors.primary)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(name, style: AppTypography.displayMd),
                      Text(displayId, style: AppTypography.titleMd.copyWith(color: AppColors.primary)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 32)),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: HGCard(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Column(
                children: [
                  _ProfileOption(
                    icon: Icons.person_outline_rounded,
                    title: 'Personal Information',
                    onTap: () {},
                  ),
                  const Divider(height: 1, indent: 56, endIndent: 24),
                  _ProfileOption(
                    icon: Icons.shield_outlined,
                    title: 'Privacy & Consent',
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const Scaffold(
                            backgroundColor: AppColors.surface,
                            extendBodyBehindAppBar: true,
                            appBar: HGAppBar(showLogo: false, title: 'Privacy'),
                            body: PrivacyConsentScreen(),
                          ),
                        ),
                      );
                    },
                  ),
                  const Divider(height: 1, indent: 56, endIndent: 24),
                  _ProfileOption(
                    icon: Icons.settings_outlined,
                    title: 'Settings',
                    onTap: () {},
                  ),
                  const Divider(height: 1, indent: 56, endIndent: 24),
                  _ProfileOption(
                    icon: Icons.logout_rounded,
                    title: 'Log Out',
                    iconColor: AppColors.errorRed,
                    textColor: AppColors.errorRed,
                    onTap: () async {
                      await AuthService().logout();
                      if (context.mounted) {
                        Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
                          MaterialPageRoute(builder: (_) => LoginScreen(onLoginSuccess: () {})), 
                          (_) => false,
                        );
                      }
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _ProfileOption extends StatelessWidget {
  final IconData icon;
  final String title;
  final VoidCallback onTap;
  final Color? iconColor;
  final Color? textColor;

  const _ProfileOption({
    required this.icon,
    required this.title,
    required this.onTap,
    this.iconColor,
    this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        child: Row(
          children: [
            Icon(icon, color: iconColor ?? AppColors.onSurfaceVariant, size: 24),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                title,
                style: AppTypography.titleMd.copyWith(color: textColor ?? AppColors.onSurface),
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: AppColors.onSurfaceVariant, size: 20),
          ],
        ),
      ),
    );
  }
}
