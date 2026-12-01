import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:ani_dash/core/models/universal/universal_media.dart';
import 'package:ani_dash/helpers/navigation.dart';

class SpotlightSection extends StatefulWidget {
  const SpotlightSection({super.key, required this.spotlightAnime});
  final List<UniversalMedia>? spotlightAnime;
  @override
  State<SpotlightSection> createState() => _SpotlightState();
}
class _SpotlightState extends State<SpotlightSection> {
  int selected = 0;
  final controller = PageController(viewportFraction: 0.92);
  @override
  void dispose() { controller.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    final items = widget.spotlightAnime?.take(8).toList() ?? <UniversalMedia>[];
    if (items.isEmpty) return const SizedBox.shrink();
    final index = selected.clamp(0, items.length - 1).toInt();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 12), child: Row(children: [
        Expanded(child: Text('In the spotlight', style: theme.textTheme.headlineSmall)),
        Text('${index + 1} / ${items.length}', style: theme.textTheme.labelLarge?.copyWith(color: c.onSurfaceVariant)),
      ])),
      SizedBox(height: MediaQuery.sizeOf(context).width > 600 ? 380 : 335,
        child: PageView.builder(
          controller: controller, itemCount: items.length,
          onPageChanged: (i) => setState(() => selected = i),
          itemBuilder: (context, i) {
            final anime = items[i];
            void open() => navigateToDetail(context, anime, 'nightly-spotlight-${anime.id}', forceFetch: true);
            return Padding(padding: const EdgeInsets.symmetric(horizontal: 5), child: ClipRRect(
              borderRadius: BorderRadius.circular(32),
              child: Stack(fit: StackFit.expand, children: [
                ColoredBox(color: c.surfaceContainerHighest),
                if (anime.highResSpotlightImage.isNotEmpty)
                  CachedNetworkImage(imageUrl: anime.highResSpotlightImage, fit: BoxFit.cover,
                    errorWidget: (_, __, ___) => const Center(child: Icon(Icons.image_not_supported_outlined))),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(
                  begin: Alignment.topCenter, end: Alignment.bottomCenter,
                  colors: [Colors.transparent, Color(0x33000000), Color(0xF2000000)], stops: [0, .38, 1]))),
                Positioned(left: 20, right: 20, bottom: 20, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('FEATURED  •  ${anime.format ?? 'ANIME'}', style: theme.textTheme.labelLarge?.copyWith(color: Colors.white70)),
                  const SizedBox(height: 8),
                  Text(anime.title.userPreferred, maxLines: 2, overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.headlineMedium?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 12),
                  FilledButton.icon(onPressed: open, icon: const Icon(Icons.arrow_forward_rounded), label: const Text('Explore episodes')),
                ])),
              ]),
            ));
          },
        ),
      ),
      const SizedBox(height: 12),
      Center(child: Row(mainAxisSize: MainAxisSize.min, children: [
        for (var i = 0; i < items.length; i++)
          Container(width: index == i ? 22 : 7, height: 7, margin: const EdgeInsets.symmetric(horizontal: 3),
            decoration: BoxDecoration(color: index == i ? c.primary : c.outlineVariant, borderRadius: BorderRadius.circular(8))),
      ])),
      const SizedBox(height: 22),
    ]);
  }
}
