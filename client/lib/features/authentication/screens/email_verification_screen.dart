import 'dart:async';

import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_colors.dart';
import '../../../providers/auth_provider.dart';
import '../../../shared/widgets/skeuo_card.dart';
import '../../../shared/widgets/tactile_button.dart';
import 'widgets/auth_shared.dart';

class EmailVerificationScreen extends StatefulWidget {
  const EmailVerificationScreen({super.key});

  @override
  State<EmailVerificationScreen> createState() =>
      _EmailVerificationScreenState();
}

class _EmailVerificationScreenState extends State<EmailVerificationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _otpController = TextEditingController();
  Timer? _cooldownTimer;
  int _resendCooldown = 0;

  @override
  void dispose() {
    _cooldownTimer?.cancel();
    _otpController.dispose();
    super.dispose();
  }

  void _startCooldown() {
    _cooldownTimer?.cancel();
    setState(() => _resendCooldown = 60);
    _cooldownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_resendCooldown <= 1) {
        timer.cancel();
        setState(() => _resendCooldown = 0);
      } else {
        setState(() => _resendCooldown--);
      }
    });
  }

  Future<void> _verifyOtp() async {
    if (!_formKey.currentState!.validate()) return;
    final auth = context.read<AuthProvider>();
    final email = auth.pendingVerificationEmail ?? auth.user?.email ?? '';
    if (email.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Registration session expired. Please sign up again.'),
        ),
      );
      auth.cancelVerification();
      context.go('/sign-up');
      return;
    }

    final ok = await auth.verifyEmail(
      email: email,
      otp: _otpController.text.trim(),
    );
    if (!mounted) return;
    if (ok) {
      context.go('/home');
    }
  }

  Future<void> _resendOtp() async {
    final auth = context.read<AuthProvider>();
    final email = auth.pendingVerificationEmail ?? auth.user?.email ?? '';
    if (email.isEmpty) return;

    final ok = await auth.resendVerificationOtp(email);
    if (!mounted) return;
    if (ok) {
      _startCooldown();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('A new 6-digit code was sent to $email.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final email =
        auth.pendingVerificationEmail ?? auth.user?.email ?? 'your email';

    return Scaffold(
      appBar: AppBar(title: const Text('Verify Email')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: SkeuoCard(
                    padding: const EdgeInsets.all(24),
                    gradient: AppColors.aiGradient,
                    child: const Icon(
                      Icons.mark_email_unread_rounded,
                      size: 48,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                Text(
                  'Enter verification code',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 8),
                Text(
                  'We sent a 6-digit verification code to $email.',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 24),
                if (auth.error != null) ...[
                  AuthErrorBanner(
                    message: auth.error!,
                    onDismiss: auth.clearError,
                  ),
                  const SizedBox(height: 16),
                ],
                TextFormField(
                  controller: _otpController,
                  keyboardType: TextInputType.number,
                  inputFormatters: [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(6),
                  ],
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  textInputAction: TextInputAction.done,
                  onFieldSubmitted: (_) => _verifyOtp(),
                  style: Theme.of(context).textTheme.headlineMedium
                      ?.copyWith(letterSpacing: 8),
                  decoration: const InputDecoration(
                    labelText: '6-Digit Code',
                    hintText: '000000',
                    counterText: '',
                  ),
                  validator: AuthValidators.otp,
                ),
                const SizedBox(height: 24),
                TactileButton(
                  label: 'Verify & Continue',
                  isLoading: auth.isLoading,
                  onPressed: _verifyOtp,
                ),
                const SizedBox(height: 12),
                TextButton(
                  onPressed: (auth.isLoading || _resendCooldown > 0)
                      ? null
                      : _resendOtp,
                  child: Text(
                    _resendCooldown > 0
                        ? 'Resend code in ${_resendCooldown}s'
                        : 'Resend verification code',
                  ),
                ),
                TextButton(
                  onPressed: auth.isLoading
                      ? null
                      : () {
                          auth.cancelVerification();
                          context.go('/sign-in');
                        },
                  child: const Text('Back to Sign In'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
