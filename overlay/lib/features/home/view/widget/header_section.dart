import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:ani_dash/nightly/nightly_hub.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:iconsax/iconsax.dart';
import 'package:ani_dash/core/services/auth_provider_enum.dart';
import 'package:ani_dash/core/models/auth/user.dart';
import 'package:ani_dash/shared/auth/providers/auth_notifier.dart';
import 'package:ani_dash/features/home/view/widget/search_model.dart';
import 'package:ani_dash/core/utils/greeting_methods.dart';
import 'package:ani_dash/core/services/notification_inbox_service.dart';
import 'package:ani_dash/features/ai/view/widgets/ask_nia_button.dart';

class HeaderSection extends ConsumerWidget {
  final bool isDesktop;
  const HeaderSection({super.key, required this.isDesktop});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activePlatform = ref.watch(
      authProvider.select((s) => s.activePlatform),
    );
    final user = ref.watch(
      authProvider.select(
        (s) =>
            activePlatform == AuthPlatform.anilist ? s.anilistUser : s.malUser,
      ),
    );
    final t = Theme.of(context);
    final c = t.colorScheme;
    return Padding(
      padding: EdgeInsets.fromLTRB(10, MediaQuery.viewPaddingOf(context).top + 6, 10, 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text('AniDash', style: t.textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -1.2))),
          const AskNiaButton(compact: true),
          const SizedBox(width: 4),
          const _NotificationInboxButton(),
          const SizedBox(width: 4),
          IconButton.filledTonal(tooltip: 'Quick access', onPressed: () => showNightlyHub(context), icon: const Icon(Icons.grid_view_rounded)),
        ]),
        const SizedBox(height: 14),
        Text('Your next adventure', style: t.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        Text('Discover something worth watching.', style: t.textTheme.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 16),
        Row(children: [
          Expanded(child: Material(
            color: c.surfaceContainerHighest, shape: const StadiumBorder(),
            child: InkWell(customBorder: const StadiumBorder(), onTap: () => context.go('/browse'),
              child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
                child: Row(children: [
                  const Icon(Icons.search_rounded),
                  const SizedBox(width: 10),
                  Expanded(child: Text('Find anime', style: t.textTheme.bodyLarge)),
                  const Icon(Icons.arrow_forward_rounded, size: 18),
                ]))),
          )),
          const SizedBox(width: 8),
          IconButton.filledTonal(tooltip: 'Anime news', onPressed: () => context.push('/news'), icon: const Icon(Icons.newspaper_outlined)),
          const SizedBox(width: 4),
          IconButton(tooltip: 'Your profile', onPressed: () => context.push(user != null ? '/settings/account/profile' : '/settings/account'), icon: _UserAvatar(user: user, size: 38)),
        ]),
      ]),
    );
  }
}

class _DiscoverCard extends StatelessWidget {
  const _DiscoverCard();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return _HeaderBaseCard(
      onTap: () => context.go('/browse'),
      gradient: LinearGradient(
        colors: [
          theme.colorScheme.primary.withValues(alpha: 0.15),
          theme.colorScheme.primary.withValues(alpha: 0.02),
        ],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      child: Row(
        children: [
          _buildLeadingIcon(theme),
          const SizedBox(width: 16),
          const Expanded(child: _DiscoverTextContent()),
          Icon(
            Iconsax.arrow_right_3,
            color: theme.colorScheme.primary,
            size: 18,
          ),
          const SizedBox(width: 8),
        ],
      ),
    );
  }

  Widget _buildLeadingIcon(ThemeData theme) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: theme.colorScheme.primary,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Icon(
        Iconsax.discover_1,
        color: theme.colorScheme.onPrimary,
        size: 22,
      ),
    );
  }
}

class _DiscoverTextContent extends StatelessWidget {
  const _DiscoverTextContent();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Discover Anime',
          style: theme.textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        Text(
          'Find your next favorite series',
          style: theme.textTheme.bodySmall?.copyWith(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
        ),
      ],
    );
  }
}

class _NewsActionBadge extends ConsumerWidget {
  const _NewsActionBadge();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return _ActionButton(
      icon: Iconsax.document_text,
      onTap: () => context.push('/news'),
    );
  }
}

class UserProfileCard extends StatelessWidget {
  final AuthUser? user;
  const UserProfileCard({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return _HeaderBaseCard(
      color: theme.colorScheme.surface,
      onTap:
          () => context.push(
            user != null ? '/settings/account/profile' : '/settings/account',
          ),
      child: Row(
        children: [
          _UserAvatar(user: user),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user != null ? getGreeting() : 'Welcome!',
                  style: theme.textTheme.labelMedium?.copyWith(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
                Text(
                  user?.name ?? 'Guest',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _UserAvatar extends StatelessWidget {
  final AuthUser? user;
  final double size;

  const _UserAvatar({this.user, this.size = 44});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final decoration = BoxDecoration(
      color: theme.colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(12),
    );

    if (user == null) {
      return Container(
        width: size,
        height: size,
        decoration: decoration,
        child: Icon(Iconsax.user, color: theme.colorScheme.primary),
      );
    }

    return Hero(
      tag: 'user-avatar',
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: CachedNetworkImage(
          imageUrl: user!.avatarUrl ?? '',
          width: size,
          height: size,
          fit: BoxFit.cover,
          errorWidget:
              (_, _, _) => Container(
                color: decoration.color,
                child: const Icon(Icons.person),
              ),
          placeholder: (_, _) => Container(color: decoration.color),
        ),
      ),
    );
  }
}

class ActionPanel extends StatelessWidget {
  final bool isDesktop;
  const ActionPanel({super.key, required this.isDesktop});

  @override
  Widget build(BuildContext context) {
    final shortcuts = <ShortcutActivator, Intent>{
      for (var key in LogicalKeyboardKey.knownLogicalKeys)
        if (key.keyLabel.length == 1 &&
            RegExp(r'[a-zA-Z0-9]').hasMatch(key.keyLabel))
          SingleActivator(key): const OpenSearchIntent(),
    };

    return FocusableActionDetector(
      autofocus: true,
      shortcuts: shortcuts,
      actions: {
        OpenSearchIntent: CallbackAction<OpenSearchIntent>(
          onInvoke: (_) => showSearchModal(context, 'search_fab'),
        ),
      },
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!isDesktop) ...[
            const _NewsActionBadge(),
            const SizedBox(width: 8),
            const _NotificationInboxButton(),
            const SizedBox(width: 8),
          ],
          const _ActionButton(icon: Iconsax.setting_2, route: '/settings'),
        ],
      ),
    );
  }
}

class _NotificationInboxButton extends ConsumerWidget {
  const _NotificationInboxButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(unreadNotificationCountProvider);
    return Badge(
      isLabelVisible: count > 0,
      label: Text(count > 99 ? '99+' : '$count'),
      child: _ActionButton(
        icon: Icons.notifications_none_rounded,
        onTap: () async {
          await context.push('/notifications');
          ref.read(unreadNotificationCountProvider.notifier).refresh();
        },
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final String? route;
  final VoidCallback? onTap;

  const _ActionButton({required this.icon, this.route, this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: theme.colorScheme.secondaryContainer.withValues(alpha: 0.5),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap ?? (route != null ? () => context.push(route!) : null),
        borderRadius: BorderRadius.circular(14),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Icon(
            icon,
            color: theme.colorScheme.onSecondaryContainer,
            size: 20,
          ),
        ),
      ),
    );
  }
}

class _HeaderBaseCard extends StatelessWidget {
  final Widget child;
  final VoidCallback? onTap;
  final Color? color;
  final Gradient? gradient;

  const _HeaderBaseCard({
    required this.child,
    this.onTap,
    this.gradient,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final radius = BorderRadius.circular(20);

    return Container(
      decoration: BoxDecoration(
        borderRadius: radius,
        border: Border.all(
          color: theme.colorScheme.outlineVariant.withValues(alpha: 0.5),
        ),
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: Material(
          color: color ?? Colors.transparent,
          child: InkWell(
            onTap: onTap,
            child: Ink(
              decoration: BoxDecoration(gradient: gradient),
              child: Padding(padding: const EdgeInsets.all(12), child: child),
            ),
          ),
        ),
      ),
    );
  }
}

class OpenSearchIntent extends Intent {
  const OpenSearchIntent();
}
