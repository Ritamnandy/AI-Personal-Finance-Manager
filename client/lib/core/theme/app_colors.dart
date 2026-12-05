import 'package:material_ui/material_ui.dart';

/// Centralized color tokens for Flowza AI (Light & Dark themes).
abstract final class AppColors {
  // Brand & Primary
  static const Color primary = Color(0xFF6352E8);
  static const Color primaryLight = Color(0xFF818CF8);
  static const Color primaryDark = Color(0xFF4338CA);
  static const Color secondary = Color(0xFF3B82F6);
  static const Color accentCyan = Color(0xFF06B6D4);

  // Light Surfaces
  static const Color lightBackground = Color(0xFFF4F3FB);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceElevated = Color(0xFFFAF9FF);
  static const Color lightBorder = Color(0xFFE6E3F5);
  static const Color lightTextPrimary = Color(0xFF14122B);
  static const Color lightTextSecondary = Color(0xFF646182);
  static const Color lightTextMuted = Color(0xFF9693B0);

  // Dark Surfaces
  static const Color darkBackground = Color(0xFF0B0E1A);
  static const Color darkSurface = Color(0xFF151A2D);
  static const Color darkSurfaceElevated = Color(0xFF1E2540);
  static const Color darkBorder = Color(0xFF283052);
  static const Color darkTextPrimary = Color(0xFFF8FAFC);
  static const Color darkTextSecondary = Color(0xFFA5B0CE);
  static const Color darkTextMuted = Color(0xFF6B7699);

  // Semantic Finance Colors
  static const Color incomeLight = Color(0xFF10B981);
  static const Color incomeDark = Color(0xFF34D399);
  static const Color incomeSoftLight = Color(0xFFDDF7EC);
  static const Color incomeSoftDark = Color(0xFF12352B);

  static const Color expenseLight = Color(0xFFF43F5E);
  static const Color expenseDark = Color(0xFFFB7185);
  static const Color expenseSoftLight = Color(0xFFFFE7EC);
  static const Color expenseSoftDark = Color(0xFF3B1826);

  static const Color warningLight = Color(0xFFF59E0B);
  static const Color warningDark = Color(0xFFFBBF24);
  static const Color warningSoftLight = Color(0xFFFEF3C7);
  static const Color warningSoftDark = Color(0xFF3B2B12);

  static const Color info = Color(0xFF3B82F6);

  // Gradients
  static const LinearGradient balanceCardGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF4F46E5), Color(0xFF6D5DF6), Color(0xFF3B82F6)],
  );

  static const LinearGradient aiGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF6366F1), Color(0xFF8B5CF6), Color(0xFF3B82F6)],
  );

  static const LinearGradient splashGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xFF13112B), Color(0xFF241D57), Color(0xFF4338CA)],
  );

  // Helper getters based on brightness
  static Color income(Brightness brightness) =>
      brightness == Brightness.dark ? incomeDark : incomeLight;

  static Color incomeSoft(Brightness brightness) =>
      brightness == Brightness.dark ? incomeSoftDark : incomeSoftLight;

  static Color expense(Brightness brightness) =>
      brightness == Brightness.dark ? expenseDark : expenseLight;

  static Color expenseSoft(Brightness brightness) =>
      brightness == Brightness.dark ? expenseSoftDark : expenseSoftLight;

  static Color warning(Brightness brightness) =>
      brightness == Brightness.dark ? warningDark : warningLight;

  static Color warningSoft(Brightness brightness) =>
      brightness == Brightness.dark ? warningSoftDark : warningSoftLight;
}
