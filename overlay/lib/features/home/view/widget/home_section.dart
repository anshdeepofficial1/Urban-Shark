import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ani_dash/core/models/universal/universal_media.dart';
import 'package:ani_dash/shared/ui/cards/anime/anime_card.dart';
import 'package:ani_dash/shared/providers/settings/ui_notifier.dart';
import 'package:ani_dash/helpers/navigation.dart';

class HomeSectionWidget extends ConsumerWidget {
  const HomeSectionWidget({super.key, required this.title, required this.mediaList, this.onTitleTap, this.fromHentaiHub = false});
  final String title;
  final List<UniversalMedia> mediaList;
  final VoidCallback? onTitleTap;
  final bool fromHentaiHub;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (mediaList.isEmpty) return const SizedBox.shrink();
    final t = Theme.of(context);
    final mode = ref.watch(uiSettingsProvider).cardStyle;
    final size = mode.getDimensions(context);
    return Padding(padding: const EdgeInsets.only(bottom: 24), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Row(children: [
        Expanded(child: Text(title, style: t.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700))),
        if (onTitleTap != null) TextButton.icon(onPressed: onTitleTap, icon: const Icon(Icons.arrow_forward_rounded), label: const Text('View all')),
      ])),
      const SizedBox(height: 8),
      SizedBox(height: size.height, child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 8), scrollDirection: Axis.horizontal,
        itemCount: mediaList.length, separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final media = mediaList[index];
          final tag = 'nightly-home-$title-${media.id}';
          return InkWell(borderRadius: BorderRadius.circular(20),
            onTap: () => navigateToDetail(context, media, tag, fromHentaiHub: fromHentaiHub || media.isAdult),
            child: AnimeCard(anime: media, tag: tag, mode: mode));
        },
      )),
    ]));
  }
}
