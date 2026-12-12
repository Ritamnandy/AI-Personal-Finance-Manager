import 'package:curved_navigation_bar/curved_navigation_bar.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';

/// Persistent 5-tab navigation shell using [StatefulShellRoute.indexedStack]
/// and [CurvedNavigationBar] with visual priority on the AI Assistant tab.
class MainNavigationShell extends StatelessWidget {
  const MainNavigationShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final currentIndex = navigationShell.currentIndex;

    final navBg = isDark ? AppColors.darkSurface : AppColors.lightSurface;
    final scaffoldBg = Theme.of(context).scaffoldBackgroundColor;
    final activeColor = isDark ? AppColors.primaryLight : AppColors.primary;
    final inactiveColor = isDark
        ? AppColors.darkTextMuted
        : AppColors.lightTextMuted;

    return Scaffold(
      extendBody: true,
      body: navigationShell,
      bottomNavigationBar: SafeArea(
        top: false,
        child: CurvedNavigationBar(
          index: currentIndex,
          height: 64,
          backgroundColor: scaffoldBg.withValues(alpha: 0.0),
          color: navBg,
          buttonBackgroundColor: activeColor,
          animationCurve: Curves.easeOutCubic,
          animationDuration: const Duration(milliseconds: 300),
          onTap: (index) {
            navigationShell.goBranch(
              index,
              initialLocation: index == currentIndex,
            );
          },
          items: [
            _NavIcon(
              icon: Icons.home_rounded,
              selected: currentIndex == 0,
              inactiveColor: inactiveColor,
              tooltip: 'Home',
            ),
            _NavIcon(
              icon: Icons.receipt_long_rounded,
              selected: currentIndex == 1,
              inactiveColor: inactiveColor,
              tooltip: 'Transactions',
            ),
            _AiNavIcon(selected: currentIndex == 2),
            _NavIcon(
              icon: Icons.pie_chart_rounded,
              selected: currentIndex == 3,
              inactiveColor: inactiveColor,
              tooltip: 'Budget',
            ),
            _NavIcon(
              icon: Icons.person_rounded,
              selected: currentIndex == 4,
              inactiveColor: inactiveColor,
              tooltip: 'Profile',
            ),
          ],
        ),
      ),
    );
  }
}

class _NavIcon extends StatelessWidget {
  const _NavIcon({
    required this.icon,
    required this.selected,
    required this.inactiveColor,
    required this.tooltip,
  });

  final IconData icon;
  final bool selected;
  final Color inactiveColor;
  final String tooltip;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: tooltip,
    child: Icon(icon, size: 24, color: selected ? Colors.white : inactiveColor),
  );
}

class _AiNavIcon extends StatelessWidget {
  const _AiNavIcon({required this.selected});

  final bool selected;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: 'FinPilot AI',
    child: Container(
      padding: EdgeInsets.all(selected ? 2 : 6),
      decoration: selected
          ? null
          : BoxDecoration(
              gradient: AppColors.aiGradient,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: AppColors.primary.withValues(alpha: 0.35),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
      child: const Icon(
        Icons.auto_awesome_rounded,
        size: 24,
        color: Colors.white,
      ),
    ),
  );
}
