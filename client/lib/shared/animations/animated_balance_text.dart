import 'package:material_ui/material_ui.dart';

import '../../core/utils/currency_formatter.dart';

/// Smoothly animates between numeric balance changes.
class AnimatedBalanceText extends StatelessWidget {
  const AnimatedBalanceText({
    super.key,
    required this.value,
    this.obscured = false,
    this.style,
    this.duration = const Duration(milliseconds: 650),
  });

  final double value;
  final bool obscured;
  final TextStyle? style;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    if (obscured) {
      return Text('₹ ••••••', style: style);
    }

    return TweenAnimationBuilder<double>(
      tween: Tween<double>(begin: 0, end: value),
      duration: duration,
      curve: Curves.easeOutCubic,
      builder: (_, animatedValue, _) =>
          Text(money(animatedValue), style: style),
    );
  }
}
