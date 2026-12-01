import 'package:flutter_test/flutter_test.dart';
import 'package:ani_dash/nightly/nightly_hub.dart';
void main() {
  test('quick access searches real actions without invented routes', () {
    expect(filterNightlyActions(''), nightlyActions);
    expect(filterNightlyActions('connected devices').single.route, '/settings/devices');
    expect(filterNightlyActions('DOWNLOAD').any((a) => a.route == '/downloads'), isTrue);
    expect(filterNightlyActions('does-not-exist'), isEmpty);
    expect(nightlyActions.map((a) => a.route).toSet().length, nightlyActions.length);
  });
}
