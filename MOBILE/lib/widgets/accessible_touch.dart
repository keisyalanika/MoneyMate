import 'package:flutter/material.dart';

/// Minimum touch target recommended by WCAG 2.5.5 / Material (44x44 dp).
const double kMinTouchTarget = 44.0;

/// Wraps a small visual widget and expands its tappable area to at least
/// [kMinTouchTarget] on both axes without changing the visual size.
class MinTapTarget extends StatelessWidget {
  final Widget child;
  final VoidCallback? onTap;
  final String? tooltip;
  final String? semanticLabel;
  final BorderRadius? borderRadius;
  final double minWidth;
  final double minHeight;

  const MinTapTarget({
    super.key,
    required this.child,
    required this.onTap,
    this.tooltip,
    this.semanticLabel,
    this.borderRadius,
    this.minWidth = kMinTouchTarget,
    this.minHeight = kMinTouchTarget,
  });

  @override
  Widget build(BuildContext context) {
    final content = ConstrainedBox(
      constraints: BoxConstraints(minWidth: minWidth, minHeight: minHeight),
      child: Center(widthFactor: 1, heightFactor: 1, child: child),
    );

    return Semantics(
      button: true,
      label: semanticLabel ?? tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: borderRadius ?? BorderRadius.circular(8),
        child: tooltip == null
            ? content
            : Tooltip(message: tooltip!, child: content),
      ),
    );
  }
}

/// Standard icon button with a guaranteed minimum tap target and a tooltip
/// (which also acts as its accessible label).
class AccessibleIconButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback? onPressed;
  final String tooltip;
  final Color? color;
  final double iconSize;
  final double minSize;

  const AccessibleIconButton({
    super.key,
    required this.icon,
    required this.onPressed,
    required this.tooltip,
    this.color,
    this.iconSize = 20,
    this.minSize = kMinTouchTarget,
  });

  @override
  Widget build(BuildContext context) {
    return IconButton(
      icon: Icon(icon, size: iconSize, color: color),
      onPressed: onPressed,
      tooltip: tooltip,
      style: IconButton.styleFrom(
        minimumSize: Size(minSize, minSize),
        padding: EdgeInsets.zero,
        tapTargetSize: MaterialTapTargetSize.padded,
      ),
    );
  }
}

/// Shared style that guarantees a text button has at least a 44 dp height.
ButtonStyle accessibleTextButtonStyle({
  Color? foregroundColor,
  EdgeInsetsGeometry padding =
      const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
  double minHeight = kMinTouchTarget,
}) {
  return TextButton.styleFrom(
    foregroundColor: foregroundColor,
    minimumSize: Size(0, minHeight),
    padding: padding,
    tapTargetSize: MaterialTapTargetSize.padded,
  );
}
