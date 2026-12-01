import 'package:flutter/material.dart';

class NightlyDestination {
  const NightlyDestination(this.label, this.icon, this.branch);
  final String label;
  final IconData icon;
  final int branch;
}

class NightlyNav extends StatelessWidget {
  const NightlyNav({super.key, required this.destinations, required this.selected, required this.onSelected});
  final List<NightlyDestination> destinations;
  final int selected;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    final index = destinations.indexWhere((d) => d.branch == selected);
    if (destinations.length < 2) return const SizedBox.shrink();
    return NavigationBar(
      selectedIndex: index < 0 ? 0 : index,
      onDestinationSelected: (i) => onSelected(destinations[i].branch),
      destinations: [
        for (final d in destinations)
          NavigationDestination(icon: Icon(d.icon), label: d.label == 'Your Library' ? 'Library' : d.label),
      ],
    );
  }
}

class NightlyNavRail extends StatelessWidget {
  const NightlyNavRail({super.key, required this.destinations, required this.selected, required this.onSelected});
  final List<NightlyDestination> destinations;
  final int selected;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    if (destinations.length < 2) return const SizedBox.shrink();
    final c = Theme.of(context).colorScheme;
    final index = destinations.indexWhere((d) => d.branch == selected);
    return SafeArea(
      right: false,
      child: NavigationRail(
        backgroundColor: c.surfaceContainer,
        indicatorColor: c.primaryContainer,
        useIndicator: true,
        selectedIndex: index < 0 ? 0 : index,
        labelType: NavigationRailLabelType.all,
        onDestinationSelected: (i) => onSelected(destinations[i].branch),
        destinations: [
          for (final d in destinations)
            NavigationRailDestination(icon: Icon(d.icon), label: Text(d.label == 'Your Library' ? 'Library' : d.label)),
        ],
      ),
    );
  }
}
