import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_constants.dart';
import '../core/theme/app_theme.dart';
import '../core/theme/theme_provider.dart';
import '../providers/auth_provider.dart';
import 'router.dart';

class FlowzaApp extends StatefulWidget {
  const FlowzaApp({
    super.key,
    this.initialLocation = '/splash',
    this.allowUnauthenticatedRoutes = false,
  });

  final String initialLocation;
  final bool allowUnauthenticatedRoutes;

  @override
  State<FlowzaApp> createState() => _FlowzaAppState();
}

class _FlowzaAppState extends State<FlowzaApp> {
  late final AppRouter _appRouter;

  @override
  void initState() {
    super.initState();
    _appRouter = AppRouter(
      context.read<AuthProvider>(),
      initialLocation: widget.initialLocation,
      allowUnauthenticatedRoutes: widget.allowUnauthenticatedRoutes,
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.watch<ThemeProvider>();

    final width = MediaQuery.of(context).size.width;
    final height = MediaQuery.of(context).size.height;

    return ScreenUtilInit(
      designSize: Size(width, height),
      minTextAdapt: true,
      splitScreenMode: true,
      child: MaterialApp.router(
        title: AppConstants.appName,
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        darkTheme: AppTheme.dark,
        themeMode: theme.mode,
        routerConfig: _appRouter.router,
      ),
    );
  }
}
