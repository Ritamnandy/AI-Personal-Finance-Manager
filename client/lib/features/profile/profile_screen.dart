import 'dart:io';

import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/theme_provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/profile_provider.dart';
import '../../shared/widgets/skeuo_card.dart';
import '../../shared/widgets/tactile_button.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  String? _localAvatarPath;

  Future<void> _pickAvatar() async {
    final picker = ImagePicker();
    final file = await picker.pickImage(
      source: ImageSource.gallery,
      maxWidth: 1024,
      imageQuality: 85,
    );
    if (file == null || !mounted) return;

    final fileBytes = await file.length();
    if (!mounted) return;
    if (fileBytes > 5 * 1024 * 1024) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Profile image must be 5 MB or smaller.'),
        ),
      );
      return;
    }

    setState(() => _localAvatarPath = file.path);
    final profile = context.read<ProfileProvider>();
    final updated = await profile.uploadProfileImage(file.path);
    if (!mounted) return;

    if (updated != null) {
      context.read<AuthProvider>().updateLocalUser(updated);
      setState(() => _localAvatarPath = null);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile picture updated.')),
      );
    } else {
      setState(() => _localAvatarPath = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            profile.error ?? 'Failed to upload profile picture.',
          ),
        ),
      );
    }
  }

  Future<void> _editNameDialog(BuildContext context, String currentName) async {
    final controller = TextEditingController(text: currentName);
    final saved = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Update Name'),
        content: TextField(
          controller: controller,
          decoration: const InputDecoration(labelText: 'Full Name'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(controller.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    controller.dispose();

    if (saved != null && saved.isNotEmpty && context.mounted) {
      final updated = await context.read<ProfileProvider>().updateProfile(
        name: saved,
      );
      if (updated != null && context.mounted) {
        context.read<AuthProvider>().updateLocalUser(updated);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final profile = context.watch<ProfileProvider>();
    final theme = context.watch<ThemeProvider>();
    final user = auth.user;
    final ImageProvider? avatarProvider = _localAvatarPath != null
        ? FileImage(File(_localAvatarPath!))
        : (user?.avatarUrl != null && user!.avatarUrl!.isNotEmpty
              ? NetworkImage(user.avatarUrl!)
              : null);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
        actions: [
          IconButton(
            tooltip: 'Settings',
            onPressed: () => context.push('/profile/settings'),
            icon: const Icon(Icons.settings_outlined),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 100),
          children: [
            SkeuoCard(
              padding: const EdgeInsets.all(20),
              child: Row(
                children: [
                  GestureDetector(
                    onTap: _pickAvatar,
                    child: Stack(
                      children: [
                        CircleAvatar(
                          radius: 34,
                          backgroundColor: AppColors.primary.withValues(
                            alpha: 0.14,
                          ),
                          backgroundImage: avatarProvider,
                          child: avatarProvider == null
                              ? Text(
                                  user?.initials ?? 'U',
                                  style: Theme.of(context).textTheme.titleLarge
                                      ?.copyWith(color: AppColors.primary),
                                )
                              : null,
                        ),
                        if (profile.isSaving)
                          Positioned.fill(
                            child: Container(
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.35),
                                shape: BoxShape.circle,
                              ),
                              child: const Center(
                                child: SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        Positioned(
                          right: 0,
                          bottom: 0,
                          child: Container(
                            padding: const EdgeInsets.all(4),
                            decoration: const BoxDecoration(
                              color: AppColors.primary,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.camera_alt_rounded,
                              size: 13,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user?.name ?? 'Flowza User',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          user?.email ?? '',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.edit_outlined),
                    onPressed: () => _editNameDialog(context, user?.name ?? ''),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            SkeuoCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Appearance',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 12),
                  SegmentedButton<ThemeMode>(
                    segments: const [
                      ButtonSegment(
                        value: ThemeMode.system,
                        label: Text('System'),
                      ),
                      ButtonSegment(
                        value: ThemeMode.light,
                        label: Text('Light'),
                      ),
                      ButtonSegment(value: ThemeMode.dark, label: Text('Dark')),
                    ],
                    selected: {theme.mode},
                    onSelectionChanged: (s) => theme.setThemeMode(s.first),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            SkeuoCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.insights_rounded),
                    title: const Text('Analytics & Monthly Reports'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.push('/home/insights'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.category_outlined),
                    title: const Text('Manage Categories'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.push('/home/categories'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.tune_rounded),
                    title: const Text('Account Settings'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.push('/profile/settings'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            TactileButton(
              label: 'Sign Out',
              outlined: true,
              icon: Icons.logout_rounded,
              onPressed: () async {
                await auth.logout();
                if (context.mounted) context.go('/welcome');
              },
            ),
          ],
        ),
      ),
    );
  }
}
