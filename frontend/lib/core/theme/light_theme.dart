import 'package:material_ui/material_ui.dart';

import 'app_colors.dart';
import 'app_radius.dart';
import 'app_typography.dart';

ThemeData buildLightTheme() {
  final colorScheme =
      ColorScheme.fromSeed(
        seedColor: AppColors.primary,
        brightness: Brightness.light,
        primary: AppColors.primary,
        secondary: AppColors.secondary,
        surface: AppColors.lightSurface,
        error: AppColors.expenseLight,
      ).copyWith(
        primaryContainer: const Color(0xFF1A4B8C),
        onPrimaryContainer: Colors.white,
        secondaryContainer: const Color(0xFF97F4D9),
        onSecondaryContainer: const Color(0xFF00382C),
        surfaceContainerLow: const Color(0xFFF3F3F9),
        surfaceContainer: const Color(0xFFEDEDF3),
        surfaceContainerHigh: const Color(0xFFE8E8EE),
        surfaceContainerHighest: const Color(0xFFE2E2E8),
        onSurface: const Color(0xFF1A1C20),
        onSurfaceVariant: const Color(0xFF434750),
        outline: const Color(0xFF70737D),
        outlineVariant: const Color(0xFFC3C6D2),
      );

  final textTheme = AppTypography.buildTextTheme(
    Brightness.light,
    AppColors.lightTextPrimary,
    AppColors.lightTextSecondary,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: AppColors.lightBackground,
    cardColor: AppColors.lightSurfaceElevated,
    dividerColor: AppColors.lightBorder,
    hintColor: AppColors.lightTextMuted,
    textTheme: textTheme,
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.lightBackground,
      foregroundColor: AppColors.lightTextPrimary,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: textTheme.titleLarge,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.lightSurface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
      border: OutlineInputBorder(
        borderRadius: AppRadius.input,
        borderSide: const BorderSide(color: AppColors.lightBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: AppRadius.input,
        borderSide: const BorderSide(color: AppColors.lightBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: AppRadius.input,
        borderSide: const BorderSide(color: AppColors.primary, width: 1.6),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: AppRadius.input,
        borderSide: const BorderSide(color: AppColors.expenseLight),
      ),
      hintStyle: textTheme.bodyMedium?.copyWith(
        color: AppColors.lightTextMuted,
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
        shape: RoundedRectangleBorder(borderRadius: AppRadius.button),
        textStyle: textTheme.labelLarge?.copyWith(color: Colors.white),
      ),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: AppColors.lightSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadius.xxl),
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: AppColors.lightSurface,
      shape: RoundedRectangleBorder(borderRadius: AppRadius.card),
    ),
  );
}
