import 'package:material_ui/material_ui.dart';

/// FinPilot Meridian corner radius scale from Stitch.
abstract final class AppRadius {
  static const double xs = 6;
  static const double sm = 10;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double xxl = 20;
  static const double pill = 9999;

  static BorderRadius get card => BorderRadius.circular(lg);
  static BorderRadius get button => BorderRadius.circular(sm);
  static BorderRadius get chip => BorderRadius.circular(pill);
  static BorderRadius get input => BorderRadius.circular(sm);
  static BorderRadius get sheet =>
      const BorderRadius.vertical(top: Radius.circular(lg));
}
