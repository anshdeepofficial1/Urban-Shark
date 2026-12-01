import 'dart:convert';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:ani_dash/core/models/anime/episode_model.dart';
import 'package:ani_dash/data/hive/models/anime_watch_progress_model.dart';
import 'package:ani_dash/features/downloads/model/download_item.dart';
import 'package:ani_dash/features/downloads/model/download_status.dart';

class EpisodeListItem extends StatelessWidget {
  final EpisodeDataModel episode;
  final int index;
  final bool isWatched;
  final double watchProgress;
  final DownloadItem? download;
  final EpisodeProgress? episodeProgress;
  final String fallbackCover;
  final Function() onTap;
  final Function() onMoreOptions;
  final VoidCallback? onDownload;
  final VoidCallback? onLongPress;
  final bool isSelected;
  final bool isSelectionMode;
  final bool isMovie;
  final bool isHindi;

  const EpisodeListItem({
    super.key,
    required this.episode,
    required this.index,
    required this.isWatched,
    required this.watchProgress,
    this.download,
    this.episodeProgress,
    required this.fallbackCover,
    required this.onTap,
    required this.onMoreOptions,
    this.onDownload,
    this.onLongPress,
    this.isSelected = false,
    this.isSelectionMode = false,
    this.isMovie = false,
    this.isHindi = false,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    final c = theme.colorScheme;
    final number = episode.number ?? index + 1;
    final rawTitle = episode.title?.trim();
    final title = isMovie && (rawTitle == null || rawTitle.isEmpty || rawTitle.startsWith('Episode '))
        ? 'Movie'
        : rawTitle == null || rawTitle.isEmpty ? 'Episode $number' : rawTitle;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      child: Material(
        color: isSelected ? c.primaryContainer : c.surfaceContainerLow,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          onLongPress: onLongPress,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (isSelectionMode) ...[
                  Icon(isSelected ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded, color: c.primary),
                  const SizedBox(width: 8),
                ],
                SizedBox(width: 108, child: AspectRatio(aspectRatio: 16 / 10, child: _buildThumbnail(context))),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (!isMovie) Text('EPISODE $number', style: theme.textTheme.labelSmall?.copyWith(color: c.primary, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 3),
                  Text(title, maxLines: 3, overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700, color: c.onSurface)),
                  const SizedBox(height: 6),
                  _buildBadges(context, theme),
                  if (download != null) ...[
                    const SizedBox(height: 5),
                    _buildDownloadStatus(theme, download!),
                  ],
                ])),
              ]),
              if (watchProgress > 0 && !isWatched) ...[
                const SizedBox(height: 12),
                ClipRRect(borderRadius: BorderRadius.circular(10), child: LinearProgressIndicator(
                  value: watchProgress.clamp(0.0, 1.0), minHeight: 5,
                  backgroundColor: c.surfaceContainerHighest, color: c.primary,
                )),
              ],
              if (!isSelectionMode) ...[
                const SizedBox(height: 4),
                Row(children: [
                  Expanded(child: Align(alignment: Alignment.centerLeft, child: TextButton.icon(
                    onPressed: onTap, icon: Icon(isWatched ? Icons.replay_rounded : Icons.play_arrow_rounded),
                    label: Text(isWatched ? 'Rewatch' : watchProgress > 0 ? 'Resume' : 'Watch'),
                  ))),
                  _buildDownloadButton(context, theme),
                  IconButton(tooltip: 'More options', icon: const Icon(Icons.more_horiz_rounded), onPressed: onMoreOptions),
                ]),
              ],
            ]),
          ),
        ),
      ),
    );
  }

  Widget _buildThumbnail(BuildContext context) {
    final theme = Theme.of(context);
    final episodeNumber = episode.number ?? index + 1;
    final thumbnail = episodeProgress?.episodeThumbnail;
    final fallbackUrl = episode.thumbnail ?? fallbackCover;

    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (thumbnail != null)
            thumbnail.startsWith('http')
                ? CachedNetworkImage(
                  imageUrl: thumbnail,
                  fit: BoxFit.cover,
                  errorWidget: (_, _, _) => _buildFallbackIcon(theme),
                )
                : Image.memory(
                  base64Decode(thumbnail),
                  fit: BoxFit.cover,
                  errorBuilder: (_, _, _) => _buildFallbackIcon(theme),
                )
          else if (fallbackUrl.isNotEmpty)
            CachedNetworkImage(
              imageUrl: fallbackUrl,
              fit: BoxFit.cover,
              httpHeaders: {
                "Referer": fallbackUrl.split('#').last,
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
              },
              errorWidget: (_, _, _) => _buildFallbackIcon(theme),
            )
          else
            Container(color: theme.colorScheme.surfaceContainer),
          if (!isMovie)
            Positioned(
              left: 4,
              bottom: 4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.6),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  '$episodeNumber',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
          if (isWatched)
            Container(
              color: Colors.black.withValues(alpha: 0.6),
              child: Center(
                child: Icon(
                  Icons.check_circle_outline_rounded,
                  color: Colors.white.withValues(alpha: 0.8),
                  size: 30,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildFallbackIcon(ThemeData theme) {
    return Container(
      color: theme.colorScheme.surfaceContainerHighest,
      child: Icon(Icons.image_not_supported, color: theme.colorScheme.outline),
    );
  }

  Widget _buildDownloadButton(BuildContext context, ThemeData theme) {
    if (download == null) {
      if (onDownload == null) return const SizedBox.shrink();
      return IconButton(
        icon: const Icon(Icons.download_rounded),
        tooltip: 'Download',
        onPressed: onDownload,
      );
    }

    switch (download!.state) {
      case DownloadStatus.downloading:
        final progress = (download!.progressPercentage * 100).toStringAsFixed(0);
        return IconButton(
          icon: SizedBox(
            width: 22,
            height: 22,
            child: Stack(
              alignment: Alignment.center,
              children: [
                CircularProgressIndicator(
                  value: download!.progressPercentage > 0 ? download!.progressPercentage : null,
                  strokeWidth: 2.5,
                  color: theme.colorScheme.primary,
                  backgroundColor: theme.colorScheme.surfaceContainerHighest,
                ),
                Icon(
                  Icons.pause_rounded,
                  size: 13,
                  color: theme.colorScheme.primary,
                ),
              ],
            ),
          ),
          tooltip: 'Pause Download ($progress%)',
          onPressed: onDownload,
        );
      case DownloadStatus.paused:
        return IconButton(
          icon: Icon(
            Icons.play_arrow_rounded,
            color: theme.colorScheme.tertiary,
          ),
          tooltip: 'Resume Download',
          onPressed: onDownload,
        );
      case DownloadStatus.queued:
        return IconButton(
          icon: Icon(
            Icons.hourglass_top_rounded,
            color: theme.colorScheme.secondary,
          ),
          tooltip: 'Queued (Tap to cancel)',
          onPressed: onDownload,
        );
      case DownloadStatus.failed || DownloadStatus.error:
        return IconButton(
          icon: Icon(
            Icons.replay_rounded,
            color: theme.colorScheme.error,
          ),
          tooltip: 'Retry Download',
          onPressed: onDownload,
        );
      case DownloadStatus.downloaded:
        return IconButton(
          icon: Icon(
            Icons.download_done_rounded,
            color: theme.colorScheme.primary,
          ),
          tooltip: 'Downloaded',
          onPressed: onMoreOptions,
        );
    }
  }

  Widget _buildDownloadStatus(ThemeData theme, DownloadItem download) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (download.state == DownloadStatus.downloading)
          SizedBox(
            width: 12,
            height: 12,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              value: download.progressPercentage,
            ),
          )
        else if (download.state == DownloadStatus.downloaded)
          Icon(
            Icons.download_done_rounded,
            size: 14,
            color: theme.colorScheme.primary,
          )
        else if (download.state == DownloadStatus.paused)
          Icon(
            Icons.pause_circle_outline,
            size: 14,
            color: theme.colorScheme.tertiary,
          ),
        const SizedBox(width: 6),
        Text(
          download.state == DownloadStatus.downloaded
              ? 'Downloaded'
              : download.state == DownloadStatus.downloading
              ? '${(download.progressPercentage * 100).toStringAsFixed(0)}%'
              : download.state.name,
          style: theme.textTheme.labelSmall?.copyWith(
            color: theme.hintColor,
            fontSize: 10,
          ),
        ),
      ],
    );
  }

  Widget _buildBadges(BuildContext context, ThemeData theme) {
    final titleLower = (episode.title ?? '').toLowerCase();
    final isHindiEp = isHindi ||
        titleLower.contains('hindi') ||
        titleLower.contains('hin dub') ||
        titleLower.contains('[hin]') ||
        titleLower.contains('(hin)');
    final isDubEp = !isHindiEp && (episode.dub == true || titleLower.contains('dub'));
    final isSubEp = episode.sub == true || titleLower.contains('sub');

    final badges = <Widget>[
      if (isHindiEp)
        Container(
          margin: const EdgeInsets.only(top: 2),
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
          decoration: BoxDecoration(
            color: Colors.orange.withValues(alpha: 0.18),
            border: Border.all(color: Colors.orange, width: 0.9),
            borderRadius: BorderRadius.circular(4),
          ),
          child: const Text(
            'HINDI DUB',
            style: TextStyle(
              color: Colors.orange,
              fontWeight: FontWeight.bold,
              fontSize: 9,
              letterSpacing: 0.4,
            ),
          ),
        )
      else if (isDubEp)
        Container(
          margin: const EdgeInsets.only(top: 2),
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
          decoration: BoxDecoration(
            color: Colors.blue.withValues(alpha: 0.15),
            border: Border.all(color: Colors.blue, width: 0.8),
            borderRadius: BorderRadius.circular(4),
          ),
          child: const Text(
            'DUB',
            style: TextStyle(
              color: Colors.blue,
              fontWeight: FontWeight.bold,
              fontSize: 9,
              letterSpacing: 0.4,
            ),
          ),
        ),
      if (isSubEp && !isHindiEp)
        Container(
          margin: const EdgeInsets.only(top: 2),
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
          decoration: BoxDecoration(
            color: Colors.teal.withValues(alpha: 0.15),
            border: Border.all(color: Colors.teal, width: 0.8),
            borderRadius: BorderRadius.circular(4),
          ),
          child: const Text(
            'SUB',
            style: TextStyle(
              color: Colors.teal,
              fontWeight: FontWeight.bold,
              fontSize: 9,
              letterSpacing: 0.4,
            ),
          ),
        ),
      if (episode.isMixed == true)
        Container(
          margin: const EdgeInsets.only(top: 2),
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
          decoration: BoxDecoration(
            color: theme.colorScheme.primary.withValues(alpha: 0.25),
            border: Border.all(color: theme.colorScheme.primary, width: 1.0),
            borderRadius: BorderRadius.circular(4),
          ),
          child: Text(
            'MIXED',
            style: TextStyle(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.bold,
              fontSize: 10,
              letterSpacing: 0.5,
            ),
          ),
        )
      else if (episode.isFiller == true)
        Container(
          margin: const EdgeInsets.only(top: 2),
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
          decoration: BoxDecoration(
            color: theme.colorScheme.primary.withValues(alpha: 0.10),
            border: Border.all(
              color: theme.colorScheme.primary.withValues(alpha: 0.5),
              width: 0.9,
            ),
            borderRadius: BorderRadius.circular(4),
          ),
          child: Text(
            'FILLER',
            style: TextStyle(
              color: theme.colorScheme.primary.withValues(alpha: 0.85),
              fontWeight: FontWeight.bold,
              fontSize: 10,
              letterSpacing: 0.5,
            ),
          ),
        ),
    ];

    if (badges.isEmpty) return const SizedBox.shrink();
    return Wrap(spacing: 6, runSpacing: 4, children: badges);
  }
}
