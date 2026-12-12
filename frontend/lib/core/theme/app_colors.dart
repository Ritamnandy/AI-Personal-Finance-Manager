import 'package:material_ui/material_ui.dart';

/// Centralized FinPilot Meridian color tokens for light and dark themes.
abstract final class AppColors {
  // Brand roles from Stitch.
  static const Color primary = Color(0xFF00346D);
  static const Color primaryLight = Color(0xFFAAC7FF);
  static const Color primaryDark = Color(0xFF00346D);
  static const Color secondary = Color(0xFF006B57);
  static const Color accentCyan = Color(0xFF7BD7BD);

  // Light surfaces and text roles.
  static const Color lightBackground = Color(0xFFF9F9FF);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceElevated = Color(0xFFFFFFFF);
  static const Color lightBorder = Color(0xFFC3C6D2);
  static const Color lightTextPrimary = Color(0xFF1A1C20);
  static const Color lightTextSecondary = Color(0xFF434750);
  static const Color lightTextMuted = Color(0xFF70737D);

  // Dark surfaces and text roles.
  static const Color darkBackground = Color(0xFF111318);
  static const Color darkSurface = Color(0xFF111318);
  static const Color darkSurfaceElevated = Color(0xFF1E2024);
  static const Color darkBorder = Color(0xFF434750);
  static const Color darkTextPrimary = Color(0xFFE2E2E8);
  static const Color darkTextSecondary = Color(0xFFC3C6D2);
  static const Color darkTextMuted = Color(0xFF8D909B);

  // Semantic finance colors.
  static const Color incomeLight = Color(0xFF006B57);
  static const Color incomeDark = Color(0xFF7BD7BD);
  static const Color incomeSoftLight = Color(0xFFD3F8EB);
  static const Color incomeSoftDark = Color(0xFF037963);

  static const Color expenseLight = Color(0xFFBA1A1A);
  static const Color expenseDark = Color(0xFFFFB4AB);
  static const Color expenseSoftLight = Color(0xFFFFDAD6);
  static const Color expenseSoftDark = Color(0xFF93000A);

  static const Color warningLight = Color(0xFF8C4A00);
  static const Color warningDark = Color(0xFFFFB785);
  static const Color warningSoftLight = Color(0xFFFFEDD5);
  static const Color warningSoftDark = Color(0xFF793B00);

  static const Color info = Color(0xFF00346D);

  // Gradients
  static const LinearGradient balanceCardGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF00346D), Color(0xFF1A4B8C)],
  );

  static const LinearGradient aiGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF006B57), Color(0xFF037963)],
  );

  static const LinearGradient splashGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xFF111318), Color(0xFF00346D)],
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
