import 'package:material_ui/material_ui.dart';

/// Quiet greys, from design/worlds. An academy's own colour appears only as [tint].
@immutable
class Tones extends ThemeExtension<Tones> {
  const Tones({
    required this.bg,
    required this.panel,
    required this.ink,
    required this.sub,
    required this.line,
    required this.soft,
    required this.fill,
    required this.onFill,
    required this.yes,
    required this.no,
    required this.tint,
  });

  static const light = Tones(
    bg: Color(0xFFEEEEED),
    panel: Color(0xFFF8F8F7),
    ink: Color(0xFF16181A),
    sub: Color(0xFF4A4E52),
    line: Color(0x26141C1C),
    soft: Color(0x12141C1C),
    fill: Color(0xFF1D1F22),
    onFill: Color(0xFFF0F1F2),
    yes: Color(0xFF3A6547),
    no: Color(0xFF8F3F2D),
    tint: Color(0xFF7C5C3C),
  );
  static const dark = Tones(
    bg: Color(0xFF1D1E20),
    panel: Color(0xFF27282B),
    ink: Color(0xFFEEEBE5),
    sub: Color(0xFFB1ADA6),
    line: Color(0x26FFFAF0),
    soft: Color(0x17FFFAF0),
    fill: Color(0xFFEEEBE5),
    onFill: Color(0xFF1B1C1E),
    yes: Color(0xFF9CC7A6),
    no: Color(0xFFE2A08E),
    tint: Color(0xFFC29B74),
  );

  final Color bg, panel, ink, sub, line, soft, fill, onFill, yes, no, tint;

  /// The academy's colour, moved lighter or darker until it can be seen on this background.
  Tones withTint(String? hex) {
    final value = hex == null ? null : int.tryParse(hex.replaceFirst('#', ''), radix: 16);
    if (value == null) return this;
    var c = HSLColor.fromColor(Color(0xFF000000 | value));
    final toDark = bg.computeLuminance() > .5;
    for (var i = 0; i < 20 && contrast(c.toColor(), panel) < 3.2; i++) {
      c = c.withLightness((c.lightness + (toDark ? -.05 : .05)).clamp(0, 1));
    }
    return copyWith(tint: c.toColor());
  }

  static double contrast(Color a, Color b) {
    final x = a.computeLuminance() + .05, y = b.computeLuminance() + .05;
    return x > y ? x / y : y / x;
  }

  @override
  Tones copyWith({Color? tint}) => Tones(
    bg: bg,
    panel: panel,
    ink: ink,
    sub: sub,
    line: line,
    soft: soft, //
    fill: fill,
    onFill: onFill,
    yes: yes,
    no: no,
    tint: tint ?? this.tint,
  );

  @override
  Tones lerp(Tones? o, double t) => o == null
      ? this
      : Tones(
          bg: Color.lerp(bg, o.bg, t)!,
          panel: Color.lerp(panel, o.panel, t)!,
          ink: Color.lerp(ink, o.ink, t)!,
          sub: Color.lerp(sub, o.sub, t)!,
          line: Color.lerp(line, o.line, t)!,
          soft: Color.lerp(soft, o.soft, t)!,
          fill: Color.lerp(fill, o.fill, t)!,
          onFill: Color.lerp(onFill, o.onFill, t)!,
          yes: Color.lerp(yes, o.yes, t)!,
          no: Color.lerp(no, o.no, t)!,
          tint: Color.lerp(tint, o.tint, t)!,
        );
}

extension Look on BuildContext {
  Tones get tones => Theme.of(this).extension<Tones>()!;
  TextTheme get text => Theme.of(this).textTheme;
  TextStyle get quiet => text.bodyMedium!.copyWith(color: tones.sub);

  /// Wide enough for a side menu and two columns.
  bool get isWide => MediaQuery.sizeOf(this).width >= 760;

  /// How long movement takes. Nothing for people who turned animations off.
  Duration get move => MediaQuery.disableAnimationsOf(this) ? Duration.zero : const Duration(milliseconds: 220);
}

/// [tint] is the academy's colour, as `#rrggbb`.
ThemeData csTheme(Brightness brightness, {String? tint}) {
  final t = (brightness == Brightness.light ? Tones.light : Tones.dark).withTint(tint);
  TextStyle style(double size, FontWeight weight, double height, [double spacing = 0]) =>
      TextStyle(fontFamily: 'packages/cs_design/Geist', fontSize: size, fontWeight: weight, height: height, letterSpacing: spacing, color: t.ink);
  final text = TextTheme(
    headlineMedium: style(25, FontWeight.w600, 1.15, -.35),
    titleLarge: style(22, FontWeight.w600, 1.2, -.25),
    titleMedium: style(16, FontWeight.w600, 1.35),
    bodyLarge: style(17, FontWeight.w400, 1.55),
    bodyMedium: style(15, FontWeight.w400, 1.45),
    bodySmall: style(13.5, FontWeight.w400, 1.4),
    labelLarge: style(15, FontWeight.w500, 1.2),
  );
  OutlineInputBorder edge(Color c, [double w = 1]) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(12),
    borderSide: BorderSide(color: c, width: w),
  );
  return ThemeData(
    brightness: brightness,
    fontFamily: 'packages/cs_design/Geist',
    textTheme: text,
    extensions: [t],
    scaffoldBackgroundColor: t.bg,
    canvasColor: t.bg,
    dividerTheme: DividerThemeData(color: t.line, space: 1, thickness: 1),
    iconTheme: IconThemeData(color: t.ink, size: 22),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    colorScheme: ColorScheme(
      brightness: brightness,
      primary: t.fill,
      onPrimary: t.onFill, //
      secondary: t.tint,
      onSecondary: t.onFill,
      error: t.no,
      onError: t.panel,
      surface: t.bg,
      onSurface: t.ink,
      onSurfaceVariant: t.sub,
      outline: t.line,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: t.panel,
      hintStyle: text.bodyMedium!.copyWith(color: t.sub),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: edge(t.line),
      enabledBorder: edge(t.line),
      focusedBorder: edge(t.ink, 2),
      errorBorder: edge(t.no),
      focusedErrorBorder: edge(t.no, 2),
      errorStyle: text.bodySmall!.copyWith(color: t.no),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: t.fill,
      contentTextStyle: text.bodyMedium!.copyWith(color: t.onFill),
      actionTextColor: t.onFill,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      width: null,
    ),
  );
}
