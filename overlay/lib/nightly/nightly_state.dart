import 'package:flutter/material.dart';

/// Common recoverable state; never presents invented content.
class NightlyState extends StatelessWidget {
  const NightlyState({super.key, required this.icon, required this.title, required this.message, this.actionLabel, this.onAction});
  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context);
    final c = t.colorScheme;
    return Center(
      child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 420),
        child: Padding(padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              width: 68, height: 68,
              decoration: BoxDecoration(color: c.secondaryContainer, borderRadius: BorderRadius.circular(26)),
              child: Icon(icon, size: 32, color: c.onSecondaryContainer),
            ),
            const SizedBox(height: 16),
            Text(title, textAlign: TextAlign.center, style: t.textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: t.textTheme.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
            if (onAction != null && actionLabel != null) ...[
              const SizedBox(height: 18),
              FilledButton.tonal(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ]),
        ),
      ),
    );
  }
}
