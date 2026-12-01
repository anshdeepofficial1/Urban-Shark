import 'package:flutter/material.dart';
import 'package:ani_dash/core/models/universal/universal_media.dart';
import 'package:ani_dash/shared/ui/cards/anime/anime_card_components.dart';

class DefaultCard extends StatelessWidget {
  const DefaultCard({super.key, required this.anime, required this.tag, required this.isHovered, this.progress});
  final UniversalMedia? anime;
  final String tag;
  final bool isHovered;
  final int? progress;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context);
    final c = t.colorScheme;
    return Material(
      color: c.surfaceContainerLow,
      borderRadius: BorderRadius.circular(20),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Expanded(child: Stack(fit: StackFit.expand, children: [
          AnimatedScale(scale: isHovered && !MediaQuery.disableAnimationsOf(context) ? 1.04 : 1, duration: const Duration(milliseconds: 180),
            child: AnimeImage(anime: anime, tag: tag, height: double.infinity)),
          if (anime?.averageScore != null)
            Positioned(right: 7, top: 7, child: DecoratedBox(
              decoration: BoxDecoration(color: c.primaryContainer, borderRadius: BorderRadius.circular(16)),
              child: Padding(padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                child: Text('★ ${anime!.averageScore!.toStringAsFixed(1)}',
                  style: t.textTheme.labelSmall?.copyWith(color: c.onPrimaryContainer, fontWeight: FontWeight.w700))),
            )),
        ])),
        Padding(padding: const EdgeInsets.fromLTRB(9, 8, 9, 9), child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
          Text(anime?.title.userPreferred ?? '', maxLines: 2, overflow: TextOverflow.ellipsis, style: t.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700)),
          if (anime?.episodes != null || progress != null)
            Text(progress != null ? '${progress!} watched' : '${anime!.episodes} episodes', maxLines: 1, overflow: TextOverflow.ellipsis,
              style: t.textTheme.labelSmall?.copyWith(color: c.onSurfaceVariant)),
        ])),
      ]),
    );
  }
}
