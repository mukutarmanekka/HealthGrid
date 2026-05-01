// lib/app.dart
// Main app entry — shell with bottom nav, routing between screens

import 'package:flutter/material.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/app_colors.dart';
import 'core/theme/app_typography.dart';
import 'models/models.dart';
import 'screens/home/home_screen.dart';
import 'screens/vault/vault_screen.dart';
import 'screens/qr_vitals_privacy.dart';
import 'screens/onboarding/onboarding_login.dart';
import 'screens/alerts_scan.dart' show ProximityAlertModal;
import 'screens/profile_screen.dart';
import 'widgets/common/common_widgets.dart';

class HealthGridApp extends StatelessWidget {
  const HealthGridApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HealthGrid',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const _AppEntry(),
    );
  }
}

class _AppEntry extends StatefulWidget {
  const _AppEntry();

  @override
  State<_AppEntry> createState() => _AppEntryState();
}

class _AppEntryState extends State<_AppEntry> {
  bool _onboarded = false;
  bool _loggedIn = false;

  @override
  Widget build(BuildContext context) {
    // Show onboarding if not completed
    if (!_onboarded) {
      return OnboardingScreen(
        onComplete: () => setState(() {
          _onboarded = true;
        }),
      );
    }
    // Show login if not authenticated
    if (!_loggedIn) {
      return LoginScreen(
        onLoginSuccess: () => setState(() => _loggedIn = true),
      );
    }
    // Show main app shell
    return const AppShell();
  }
}

class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _currentIndex = 0;

  static const _user = UserModel.demo;

  late final List<Widget> _screens = [
    HomeScreen(
      user: _user,
      onViewTimeline: () => setState(() => _currentIndex = 1),
      onViewAllRecords: () => setState(() => _currentIndex = 1),
    ),
    const VaultScreen(),
    const _AlertsScreen(),
    const PrivacyConsentScreen(),
  ];

  void _onTabTap(int i) {
    if (i == 2) {
      // QR Share shown as modal
      showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        backgroundColor: Colors.transparent,
        builder: (_) => const _QRShareModal(),
      );
      return;
    }
    setState(() => _currentIndex = i);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      extendBody: true,
      body: Stack(
        children: [
          // Main screen
          IndexedStack(
            index: _currentIndex,
            children: [
              // Wrap each in HGAppBar
              _ScreenWithAppBar(
                actions: [
                  IconButton(
                    icon: const Icon(Icons.notifications_outlined),
                    onPressed: () => ProximityAlertModal.show(context),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(right: 12),
                    child: GestureDetector(
                      onTap: () => setState(() => _currentIndex = 4),
                      child: CircleAvatar(
                        radius: 18,
                        backgroundColor: AppColors.primaryFixed,
                        child: Text(_user.name[0], style: AppTypography.titleMd.copyWith(color: AppColors.primary)),
                      ),
                    ),
                  ),
                ],
                child: _screens[0],
              ),
              const _ScreenWithAppBar(child: VaultScreen()),
              const SizedBox.shrink(),
              const _ScreenWithAppBar(child: _AlertsScreen()),
              const _ScreenWithAppBar(child: ProfileScreen()),
            ],
          ),

          // Bottom nav overlay
          Align(
            alignment: Alignment.bottomCenter,
            child: HGBottomNav(
              currentIndex: _currentIndex,
              onTap: _onTabTap,
            ),
          ),
        ],
      ),
    );
  }
}

class _ScreenWithAppBar extends StatelessWidget {
  final Widget child;
  final List<Widget>? actions;
  const _ScreenWithAppBar({required this.child, this.actions});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      extendBodyBehindAppBar: true,
      appBar: HGAppBar(actions: actions),
      body: child,
    );
  }
}

class _AlertsScreen extends StatelessWidget {
  const _AlertsScreen();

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
                Text('Alerts', style: AppTypography.displayMd),
                Text('सूचनाएं', style: AppTypography.hindiSecondary),
                const SizedBox(height: 24),
                GestureDetector(
                  onTap: () => ProximityAlertModal.show(context),
                  child: Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppColors.errorContainer,
                      borderRadius: BorderRadius.circular(20),
                      border: const Border(left: BorderSide(color: AppColors.errorRed, width: 4)),
                    ),
                    child: Row(children: [
                      Container(
                        width: 44, height: 44,
                        decoration: BoxDecoration(color: AppColors.errorRed, borderRadius: BorderRadius.circular(12)),
                        child: const Icon(Icons.warning_rounded, color: Colors.white, size: 22),
                      ),
                      const SizedBox(width: 14),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Proximity Alert', style: AppTypography.titleMd.copyWith(color: AppColors.errorRed)),
                        Text('Dengue case within 50m. Tap for details.', style: AppTypography.bodySm),
                      ])),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 100)),
      ],
    );
  }
}

class _QRShareModal extends StatelessWidget {
  const _QRShareModal();

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.92,
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: const QRShareScreen(),
    );
  }
}
