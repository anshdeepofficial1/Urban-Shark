import 'package:flutter/material.dart';

/// Flutter-supported Material 3 roles; no experimental Compose-only APIs.
ThemeData nightlyTheme(ThemeData base) {
  final c = base.colorScheme;
  final rounded = RoundedRectangleBorder(borderRadius: BorderRadius.circular(24));
  final t = base.textTheme;
  return base.copyWith(
    useMaterial3: true,
    textTheme: t.copyWith(
      displaySmall: t.displaySmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -1.5),
      headlineMedium: t.headlineMedium?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.8),
      titleLarge: t.titleLarge?.copyWith(fontWeight: FontWeight.w700, letterSpacing: -0.35),
    ),
    cardTheme: CardThemeData(color: c.surfaceContainerLow, elevation: 0, shape: rounded, clipBehavior: Clip.antiAlias),
    appBarTheme: base.appBarTheme.copyWith(elevation: 0, scrolledUnderElevation: 0, centerTitle: false),
    filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(minimumSize: const Size(48, 48), shape: const StadiumBorder())),
    outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(minimumSize: const Size(48, 48), shape: const StadiumBorder())),
    inputDecorationTheme: base.inputDecorationTheme.copyWith(
      filled: true, fillColor: c.surfaceContainerHighest,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide(color: c.primary, width: 2)),
    ),
    navigationBarTheme: NavigationBarThemeData(
      height: 68, backgroundColor: c.surfaceContainer, indicatorColor: c.primaryContainer,
      indicatorShape: const StadiumBorder(), elevation: 0,
      labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
    ),
    chipTheme: base.chipTheme.copyWith(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
    bottomSheetTheme: base.bottomSheetTheme.copyWith(shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(32))), showDragHandle: true),
  );
}
