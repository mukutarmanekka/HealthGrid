// lib/core/theme/app_colors.dart

import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  // === PRIMARY PALETTE ===
  static const Color primary = Color(0xFF5300B7);
  static const Color primaryContainer = Color(0xFF6D28D9);
  static const Color onPrimary = Color(0xFFFFFFFF);
  static const Color primaryFixed = Color(0xFFEBDDFF);
  static const Color primaryFixedDim = Color(0xFFD0BCFF);

  // === SECONDARY (VIBRANT PINK) ===
  static const Color secondary = Color(0xFFE91E8C);
  static const Color secondaryFixed = Color(0xFFFFD8E8);
  static const Color secondaryFixedDim = Color(0xFFFFB0CD);
  static const Color onSecondaryFixed = Color(0xFF3E0021);

  // === SURFACE HIERARCHY ===
  static const Color surface = Color(0xFFFDF8FA);           // Layer 1: Base
  static const Color surfaceContainerLow = Color(0xFFF7F2F4); // Layer 2: Content areas
  static const Color surfaceContainerLowest = Color(0xFFFFFFFF); // Layer 3: Interactive "lifted" cards
  static const Color surfaceContainerHigh = Color(0xFFEDE8EA);

  // === ON-SURFACE ===
  static const Color onSurface = Color(0xFF1C1B1D);        // Never pure black
  static const Color onSurfaceVariant = Color(0xFF4A4455);
  static const Color outlineVariant = Color(0xFFCAC4D0);

  // === SEMANTIC COLORS ===
  static const Color successGreen = Color(0xFF10B981);
  static const Color warningAmber = Color(0xFFF59E0B);
  static const Color errorRed = Color(0xFFDC2626);
  static const Color errorContainer = Color(0xFFFFEDED);

  // === GRADIENT STOPS ===
  static const LinearGradient primaryGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [primary, primaryContainer],
  );

  static const LinearGradient abhaCardGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF5300B7), Color(0xFF7C3AED)],
  );

  // === GLASS MORPHISM ===
  static Color glassBackground = surface.withOpacity(0.85);
  static Color ambientShadow = onSurface.withOpacity(0.04);
  static Color ghostBorder = outlineVariant.withOpacity(0.15);
}
