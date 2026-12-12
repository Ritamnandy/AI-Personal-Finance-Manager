import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'app/app.dart';
import 'app/dependency_injection.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await dotenv.load(fileName: '.env');
  } catch (_) {
    // Allow fallback to --dart-define / defaults if .env is absent.
  }

  final dependencies = AppDependencies();
  const visualReview = bool.fromEnvironment('FINPILOT_VISUAL_REVIEW');
  const reviewRoute = String.fromEnvironment(
    'FINPILOT_REVIEW_ROUTE',
    defaultValue: '/splash',
  );
  runApp(
    MultiProvider(
      providers: dependencies.providers,
      child: FlowzaApp(
        initialLocation: visualReview ? reviewRoute : '/splash',
        allowUnauthenticatedRoutes: visualReview,
      ),
    ),
  );
}
