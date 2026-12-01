import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ani_dash/nightly/nightly_nav.dart';
import 'package:ani_dash/nightly/nightly_theme.dart';

void main() {
  test('theme keeps semantic color roles and enables Material 3', () {
    final original = ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo, brightness: Brightness.dark));
    final result = nightlyTheme(original);
    expect(result.useMaterial3, isTrue);
    expect(result.colorScheme, original.colorScheme);
    expect(result.brightness, Brightness.dark);
  });
  testWidgets('navigation uses branch IDs, not visible indexes', (tester) async {
    int? selected;
    await tester.pumpWidget(MaterialApp(home: Scaffold(bottomNavigationBar: NightlyNav(
      destinations: const [
        NightlyDestination('Home', Icons.home, 0),
        NightlyDestination('Your Library', Icons.bookmark, 4),
      ],
      selected: 0,
      onSelected: (id) => selected = id,
    ))));
    await tester.tap(find.text('Library'));
    expect(selected, 4);
  });
  testWidgets('one visible destination does not render an invalid NavigationBar', (tester) async {
    await tester.pumpWidget(MaterialApp(home: Scaffold(bottomNavigationBar: NightlyNav(
      destinations: const [NightlyDestination('Home', Icons.home, 0)],
      selected: 0,
      onSelected: (_) {},
    ))));
    expect(find.byType(NavigationBar), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
