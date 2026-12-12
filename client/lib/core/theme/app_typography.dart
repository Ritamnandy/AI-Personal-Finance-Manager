import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

/// FinPilot Meridian type roles. Display and headings use Plus Jakarta Sans;
/// body copy and labels use Instrument Sans; financial metadata uses Red Hat Mono.
abstract final class AppTypography {
  static TextTheme buildTextTheme(
    Brightness brightness,
    Color primaryText,
    Color secondaryText,
  ) {
    final base = brightness == Brightness.dark
        ? ThemeData.dark().textTheme
        : ThemeData.light().textTheme;
    final heading = GoogleFonts.plusJakartaSans().fontFamily;
    final body = GoogleFonts.instrumentSans().fontFamily;
    TextStyle style({
      required String? family,
      required double size,
      required FontWeight weight,
      required double height,
      required double spacing,
      Color? color,
    }) => TextStyle(
      fontFamily: family,
      fontSize: size,
      fontWeight: weight,
      height: height,
      letterSpacing: spacing,
      color: color ?? primaryText,
      fontFeatures: const [FontFeature.tabularFigures()],
    );

    return base.copyWith(
      displayLarge: style(
        family: heading,
        size: 32,
        weight: FontWeight.w700,
        height: 38 / 32,
        spacing: -0.5,
      ),
      displayMedium: style(
        family: heading,
        size: 26,
        weight: FontWeight.w700,
        height: 32 / 26,
        spacing: -0.3,
      ),
      headlineMedium: style(
        family: heading,
        size: 20,
        weight: FontWeight.w600,
        height: 26 / 20,
        spacing: -0.2,
      ),
      titleLarge: style(
        family: heading,
        size: 17,
        weight: FontWeight.w600,
        height: 22 / 17,
        spacing: -0.1,
      ),
      titleMedium: style(
        family: body,
        size: 15,
        weight: FontWeight.w600,
        height: 20 / 15,
        spacing: 0,
      ),
      bodyLarge: style(
        family: body,
        size: 15,
        weight: FontWeight.w400,
        height: 22 / 15,
        spacing: 0,
      ),
      bodyMedium: style(
        family: body,
        size: 14,
        weight: FontWeight.w400,
        height: 20 / 14,
        spacing: 0,
        color: secondaryText,
      ),
      bodySmall: style(
        family: body,
        size: 12,
        weight: FontWeight.w400,
        height: 16 / 12,
        spacing: 0.1,
        color: secondaryText,
      ),
      labelLarge: style(
        family: body,
        size: 14,
        weight: FontWeight.w600,
        height: 18 / 14,
        spacing: 0.1,
      ),
      labelMedium: style(
        family: body,
        size: 12,
        weight: FontWeight.w600,
        height: 16 / 12,
        spacing: 0.2,
      ),
      labelSmall: style(
        family: body,
        size: 12,
        weight: FontWeight.w600,
        height: 16 / 12,
        spacing: 0.25,
        color: secondaryText,
      ),
    );
  }

  static TextStyle get monoSm => GoogleFonts.redHatMono(
    fontSize: 12,
    fontWeight: FontWeight.w500,
    height: 16 / 12,
    letterSpacing: 0.2,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
}
