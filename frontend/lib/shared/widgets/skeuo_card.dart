import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_radius.dart';
import '../../core/theme/app_spacing.dart';

/// Elevated FinPilot surface with a subtle outline and Stitch elevation.
class SkeuoCard extends StatelessWidget {
  const SkeuoCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(AppSpacing.cardPadding),
    this.margin = EdgeInsets.zero,
    this.borderRadius,
    this.gradient,
    this.color,
    this.onTap,
    this.borderColor,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry margin;
  final BorderRadius? borderRadius;
  final Gradient? gradient;
  final Color? color;
  final VoidCallback? onTap;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final radius = borderRadius ?? AppRadius.card;
    final surfaceColor =
        color ??
        (isDark
            ? AppColors.darkSurfaceElevated
            : AppColors.lightSurfaceElevated);
    final outlineColor = borderColor ?? AppColors.lightBorder;

    final content = Container(
      margin: margin,
      decoration: BoxDecoration(
        color: gradient == null ? surfaceColor : null,
        gradient: gradient,
        borderRadius: radius,
        border: Border.all(
          color: gradient != null
              ? Colors.white.withValues(alpha: 0.22)
              : (isDark ? AppColors.darkBorder : outlineColor),
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D001B3E),
            blurRadius: 10,
            offset: Offset(0, 2),
          ),
        ],
      ),
      padding: padding,
      child: child,
    );

    if (onTap == null) return content;

    return Material(
      color: Colors.transparent,
      child: InkWell(onTap: onTap, borderRadius: radius, child: content),
    );
  }
}
