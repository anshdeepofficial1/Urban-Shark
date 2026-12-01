#!/usr/bin/env python3
"""Integrate the independently authored Nightly UI with the pinned upstream."""
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
app = pathlib.Path(sys.argv[1]).resolve()
def replace(path, old, new):
    p = app / path
    s = p.read_text()
    if s.count(old) != 1:
        raise RuntimeError(f"Unexpected upstream layout: {path}: {old[:70]}")
    p.write_text(s.replace(old, new, 1))

shutil.copytree(ROOT / "overlay", app, dirs_exist_ok=True)
replace("lib/main.dart", "import 'dart:ui';", "import 'dart:ui';\nimport 'package:ani_dash/nightly/nightly_theme.dart';")
replace("lib/main.dart", "theme: lightTheme,", "theme: nightlyTheme(lightTheme),")
replace("lib/main.dart", "darkTheme: darkTheme,", "darkTheme: nightlyTheme(darkTheme),")
replace("lib/main.dart", "return MaterialApp.router(", "return MaterialApp.router(\n          title: 'AniDash Nightly',")
replace("lib/router/router_wrapper.dart", "import 'dart:async';", "import 'dart:async';\nimport 'package:ani_dash/nightly/nightly_nav.dart';")
# Replace mobile navigation layout while retaining branch management and services.
p = app / "lib/router/router_wrapper.dart"
s = p.read_text()
start = s.index("    return PopScope(", s.index("    if (isWide) {", s.index("  Widget build(BuildContext context)")))
end = s.index("\n  }\n}\n\nclass _SideNav", start)
s = s[:start] + """    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        if (widget.navigationShell.currentIndex != 0) {
          _onNavTap(0, visibleNavItems);
        } else {
          showExitConfirmationDialog(context, isSystemExit: true);
        }
      },
      child: Scaffold(
        body: Row(children: [
          if ((MediaQuery.sizeOf(context).width >= 600 && MediaQuery.sizeOf(context).height >= 480))
            NightlyNavRail(
              destinations: [
                for (final item in visibleNavItems)
                  NightlyDestination(item.label, item.icon, item.branchIndex),
              ],
              selected: widget.navigationShell.currentIndex,
              onSelected: (branch) => _onNavTap(branch, visibleNavItems),
            ),
          Expanded(child: PageView(
            controller: _pageController,
            physics: const NeverScrollableScrollPhysics(),
            children: [
              for (final item in visibleNavItems)
                _KeepAliveWrapper(child: widget.children[item.branchIndex]),
            ],
          )),
        ]),
        bottomNavigationBar: (MediaQuery.sizeOf(context).width >= 600 && MediaQuery.sizeOf(context).height >= 480) ? null : NightlyNav(
          destinations: [
            for (final item in visibleNavItems)
              NightlyDestination(item.label, item.icon, item.branchIndex),
          ],
          selected: widget.navigationShell.currentIndex,
          onSelected: (branch) => _onNavTap(branch, visibleNavItems),
        ),
      ),
    );""" + s[end:]
# Remove unused private old mobile navigation widgets only if they form a contiguous block.
a = s.index("class _SideNav")
b = s.index("void showExitConfirmationDialog", a)
s = s[:a] + s[b:]
# Remove obsolete compact scroll state and watcher.
a = s.index("  bool _navigationCompact")
b = s.index("  bool get _isWatchingVideo", a)
s = s[:a] + s[b:]
s = s.replace("    final themeSettings = ref.watch(themeSettingsProvider);\n", "")
s = s.replace("    final isWide = MediaQuery.sizeOf(context).width > 800;", "    final isWide = MediaQuery.sizeOf(context).width >= 1000 && const {TargetPlatform.windows, TargetPlatform.macOS, TargetPlatform.linux}.contains(defaultTargetPlatform);")
s = s.replace("import 'dart:async';", "import 'dart:async';\nimport 'package:flutter/foundation.dart';")
s = s.replace("import 'package:ani_dash/shared/providers/settings/theme_notifier.dart';\n", "")
# dart:ui may be used by remaining helper widgets; let analyzer flag it if unused.
p.write_text(s)
replace("android/app/build.gradle.kts", 'applicationId = "com.anidash.anime"', 'applicationId = "com.anidash.anime.nightly"')
# Production Firebase config is not registered for the independent package.
replace("android/app/build.gradle.kts", '    id("com.google.gms.google-services")\n', '')
replace("android/app/src/main/AndroidManifest.xml", 'android:label="AniDash"', 'android:label="AniDash Nightly"')
replace("lib/core/services/update_service.dart", "https://api.github.com/repos/anshdeepofficial1/AniDash/releases?per_page=10", "https://api.github.com/repos/anshdeepofficial1/Urban-Shark/releases?per_page=10")
replace("lib/core/models/settings/theme_model.dart", "orElse: () => FlexScheme.red,", "orElse: () => FlexScheme.indigo,")
print("Nightly overlay assembled")
