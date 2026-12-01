import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class NightlyAction {
  const NightlyAction(this.title, this.subtitle, this.icon, this.route);
  final String title;
  final String subtitle;
  final IconData icon;
  final String route;
}

const nightlyActions = [
  NightlyAction('Watch history', 'Resume or review past episodes', Icons.history_rounded, '/watch-history'),
  NightlyAction('Offline library', 'Downloaded episodes and active transfers', Icons.download_rounded, '/downloads'),
  NightlyAction('Connected devices', 'Pair AniDash Go and manage devices', Icons.devices_rounded, '/settings/devices'),
  NightlyAction('Extensions', 'Installed sources and repositories', Icons.extension_rounded, '/extensions'),
  NightlyAction('News', 'Read anime news', Icons.newspaper_rounded, '/news'),
  NightlyAction('Notifications', 'Your notification inbox', Icons.notifications_outlined, '/notifications'),
  NightlyAction('Playback', 'Player preferences and controls', Icons.play_circle_outline_rounded, '/settings/player'),
  NightlyAction('Appearance', 'Theme, colors and display', Icons.palette_outlined, '/settings/theme'),
  NightlyAction('Tracking and sync', 'Manage tracking services', Icons.sync_rounded, '/settings/tracking'),
  NightlyAction('Storage and backup', 'Manage local app data', Icons.storage_rounded, '/settings/data'),
  NightlyAction('Account', 'Connect or manage accounts', Icons.person_outline_rounded, '/settings/account'),
  NightlyAction('Settings', 'All application preferences', Icons.settings_outlined, '/settings'),
];

List<NightlyAction> filterNightlyActions(String query) {
  final terms = query.trim().toLowerCase().split(RegExp(r'\s+')).where((term) => term.isNotEmpty);
  return nightlyActions.where((action) {
    final haystack = '${action.title} ${action.subtitle}'.toLowerCase();
    return terms.every(haystack.contains);
  }).toList();
}

Future<void> showNightlyHub(BuildContext context) async {
  final router = GoRouter.of(context);
  final route = await showModalBottomSheet<String>(
    context: context,
    useRootNavigator: true,
    useSafeArea: true,
    isScrollControlled: true,
    builder: (_) => const NightlyHub(),
  );
  if (route != null && context.mounted) {
    router.push(route);
  }
}

class NightlyHub extends StatefulWidget {
  const NightlyHub({super.key});
  @override
  State<NightlyHub> createState() => _NightlyHubState();
}

class _NightlyHubState extends State<NightlyHub> {
  String query = '';
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context);
    final c = t.colorScheme;
    final actions = filterNightlyActions(query);
    return FractionallySizedBox(
      heightFactor: .88,
      child: Padding(
        padding: EdgeInsets.fromLTRB(20, 0, 20, 12 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Quick access', style: t.textTheme.headlineMedium),
          const SizedBox(height: 5),
          Text('Jump to the tools you use most.', style: t.textTheme.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 16),
          TextField(
            onChanged: (value) => setState(() => query = value),
            textInputAction: TextInputAction.search,
            decoration: const InputDecoration(prefixIcon: Icon(Icons.search_rounded), hintText: 'Find a feature'),
          ),
          const SizedBox(height: 12),
          Expanded(child: actions.isEmpty
            ? Center(child: Text('No matching features', style: t.textTheme.titleMedium))
            : ListView.separated(
                itemCount: actions.length,
                separatorBuilder: (_, __) => const SizedBox(height: 5),
                itemBuilder: (context, index) {
                  final action = actions[index];
                  return Material(
                    color: c.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(18),
                    clipBehavior: Clip.antiAlias,
                    child: ListTile(
                      leading: Icon(action.icon, color: c.primary),
                      title: Text(action.title),
                      subtitle: Text(action.subtitle),
                      trailing: const Icon(Icons.arrow_outward_rounded, size: 18),
                      onTap: () => Navigator.pop(context, action.route),
                    ),
                  );
                },
              )),
        ]),
      ),
    );
  }
}
