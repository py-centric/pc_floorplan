// ignore: deprecated_member_use
import 'package:flutter/material.dart';

class FloorplanTheme {
  const FloorplanTheme({
    required this.canvasBg,
    required this.gridLine,
    required this.defaultTableFill,
    required this.borderColor,
    required this.selectedBorderColor,
    required this.textColor,
    required this.statusColors,
  });

  factory FloorplanTheme.fromColorScheme(
    ColorScheme scheme, {
    Map<String, Color>? statusOverrides,
  }) {
    final defaults = <String, Color>{
      'free': scheme.primaryContainer,
      'seated': scheme.secondaryContainer,
      'ordering': scheme.tertiaryContainer,
      'eating': scheme.surfaceContainerHighest,
      'bill': scheme.errorContainer,
      'cleaning': scheme.surfaceContainerHigh,
      'reserved': scheme.surfaceContainerLow,
    };
    if (statusOverrides != null) {
      defaults.addAll(statusOverrides);
    }
    return FloorplanTheme(
      canvasBg: scheme.surfaceContainerLowest,
      gridLine: scheme.outlineVariant,
      defaultTableFill: scheme.surfaceContainerHigh,
      borderColor: scheme.outline,
      selectedBorderColor: scheme.primary,
      textColor: scheme.onSurface,
      statusColors: defaults,
    );
  }

  final Color canvasBg;
  final Color gridLine;
  final Color defaultTableFill;
  final Color borderColor;
  final Color selectedBorderColor;
  final Color textColor;
  final Map<String, Color> statusColors;

  Color resolveStatusColor(String? status) {
    if (status == null) return defaultTableFill;
    return statusColors[status] ?? defaultTableFill;
  }
}
